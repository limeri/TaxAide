import { PathWalker } from '../interview/pathWalker';
import type { DoneWalk } from '../interview/walk';
import { isStudentAge, isUnder19 } from '../model/ages';
import { ClaimAnswers } from './claimAnswers';
import {
  GRANDPARENT_CLAIMS_CHILD, GRANDPARENT_CLAIMS_PARENT, OTHER_PARENT_CLAIMS_CHILD, PARENT_CLAIMS_CHILD, type ClaimTable,
} from './claimTranslations';
import { Who, type Adult, type HouseholdFactId } from './householdFacts';
import { HouseholdReader, NeedsHouseholdAnswer } from './householdReader';
import {
  filingStatus, isDependent, isWorthClaiming, type Choice, type HouseholdDone, type HouseholdWalk, type OtherParentResult, type RuledOut,
} from './householdResult';
import { couldClaim, hasOtherParent, parentFilesJointly, type Claimant, type ClaimContext } from './householdRules';

const ADULTS: readonly Adult[] = ['parent', 'grandparent'];
/** The box that asks whether the tiebreaker winner agreed; Yes there means the claim needs that agreement. */
const AGREEMENT_BOX = '1.18';
/** The result box for a noncustodial parent claiming through Form 8332. */
const RELEASE_RESULT = '1.52';

/**
 * Works out a household's next question, or every choice of who claims the child. It starts with the middle
 * generation, then walks the charts once for each claim. Like PathWalker, it starts from the top every time.
 */
export class HouseholdWalker {
  constructor(private readonly charts = new PathWalker()) {}

  /**
   * Works out the next step from the household's answers.
   * @param answers - Every answer given so far.
   * @returns The next question, or the finished choices.
   * @throws {ChartError} When the chart tables are broken (a programming mistake).
   * @throws {Error} When a chart question has no translation (a programming mistake).
   */
  walk(answers: ReadonlyMap<HouseholdFactId, string>): HouseholdWalk {
    const h = new HouseholdReader(answers);
    try {
      askAboutParentFirst(h);
      return this.allClaims(h);
    } catch (signal) {
      if (signal instanceof NeedsHouseholdAnswer) return { kind: 'ask', fact: signal.factId, used: h.used() };
      throw signal;
    }
  }

  /**
   * Works out every claim: the grandparent for the parent, each adult for the child, then the other parent.
   * @param h - The household's answers.
   * @returns The finished choices.
   * @throws {NeedsHouseholdAnswer} When an answer is still needed.
   * @throws {Error} When the charts or translations are broken.
   */
  private allClaims(h: HouseholdReader): HouseholdDone {
    const parentAsDependent = this.claim(h, GRANDPARENT_CLAIMS_PARENT, { chosen: 'parent', parentIsDependent: false });
    const parentIsDependent = isDependent(parentAsDependent) && h.yes('grandparentMustFile');
    const results = ADULTS.map((claimant) => this.choice(h, { chosen: claimant, parentIsDependent }, claimant, parentAsDependent));
    const otherParent = hasOtherParent(h) ? this.otherParent(h, parentIsDependent) : undefined;
    return {
      kind: 'done', parentAsDependent, otherParent, used: h.used(),
      choices: results.filter((result): result is Choice => 'parent' in result),
      ruledOut: results.filter((result): result is RuledOut => 'claim' in result),
    };
  }

  /**
   * Works out one choice: what each adult gets when this one claims the child.
   * @param h - The household's answers.
   * @param context - The choice being worked out.
   * @param claimant - Who claims the child.
   * @param parentAsDependent - The grandparent's result for the parent, which can also make them head of household.
   * @returns The choice, or why it is ruled out.
   * @throws {NeedsHouseholdAnswer} When an answer is still needed.
   * @throws {Error} When the charts or translations are broken.
   */
  private choice(h: HouseholdReader, context: ClaimContext, claimant: Adult, parentAsDependent: DoneWalk): Choice | RuledOut {
    const claims = { parent: PARENT_CLAIMS_CHILD, grandparent: GRANDPARENT_CLAIMS_CHILD };
    const own = this.claim(h, claims[claimant], context);
    if (!isWorthClaiming(own)) return { claimant, claim: own };
    const parent = claimant === 'parent' ? own : this.claim(h, claims.parent, context);
    const grandparent = claimant === 'grandparent' ? own : this.claim(h, claims.grandparent, context);
    return {
      claimant,
      needsAgreementFrom: agreementNeeded(h, claimant, own),
      parent: { status: filingStatus(h, 'parent', [parent]), claim: parent },
      grandparent: { status: filingStatus(h, 'grandparent', [grandparent, parentAsDependent]), claim: grandparent },
    };
  }

  /**
   * Works out whether the other parent can claim the child.
   * @param h - The household's answers.
   * @param parentIsDependent - Whether the grandparent can claim the parent.
   * @returns The outcome and the chart result behind it.
   * @throws {NeedsHouseholdAnswer} When an answer is still needed.
   * @throws {Error} When the charts or translations are broken.
   */
  private otherParent(h: HouseholdReader, parentIsDependent: boolean): OtherParentResult {
    const claim = this.claim(h, OTHER_PARENT_CLAIMS_CHILD, { chosen: 'other', parentIsDependent });
    if (!isDependent(claim)) return { outcome: 'no', claim };
    if (claim.resultId === RELEASE_RESULT) return { outcome: 'byRelease', claim };
    return { outcome: neededAgreement(claim) ? 'ifParentAgrees' : 'yes', claim };
  }

  /**
   * Walks the charts for one claim.
   * @param h - The household's answers.
   * @param table - The claim's translations.
   * @param context - The choice being worked out.
   * @returns The chart result.
   * @throws {NeedsHouseholdAnswer} When an answer is still needed.
   * @throws {Error} When a chart question has no translation, or the chart tables are broken.
   */
  private claim(h: HouseholdReader, table: ClaimTable, context: ClaimContext): DoneWalk {
    const walk = this.charts.walk(new ClaimAnswers(table, h, context));
    if (walk.kind === 'done') return walk;
    throw new Error(`The household questions don't cover "${walk.fact}". Add it to src/household/claimTranslations.ts.`);
  }
}

/**
 * Asks about the parent, then the child, before any claim is worked out, since the parent comes first.
 * Every question here is one the claims would ask anyway; this only sets the order.
 * @param h - The household's answers.
 * @throws {NeedsHouseholdAnswer} At the first question not answered yet.
 */
function askAboutParentFirst(h: HouseholdReader): void {
  h.value('allCitizensWithSsn');
  h.value('parentRelationship');
  const jointly = parentFilesJointly(h);
  if (h.yes('parentMarried') && !jointly) h.value('parentSpouseApart');
  if (isStudentAge(h.value('parentAge'))) h.value('parentStudent');
  h.value('parentMonthsWithGrandparent');
  if (!jointly) askAboutParentSupport(h);
  h.value('childAge');
  h.value('childMonthsWithParent');
  h.value('childMonthsWithGrandparent');
}

/**
 * Asks who supported the parent, and the parent's income when that could make them a qualifying relative.
 * @param h - The household's answers.
 * @throws {NeedsHouseholdAnswer} At the first question not answered yet.
 */
function askAboutParentSupport(h: HouseholdReader): void {
  const supported = h.value('parentSupporter') === Who.grandparent;
  const age = h.value('parentAge');
  const youngEnough = isUnder19(age) || (isStudentAge(age) && h.yes('parentStudent'));
  if (supported && !youngEnough) h.value('parentIncomeUnderLimit');
}

/**
 * Checks whether a claim got through only because the tiebreaker winner agreed.
 * @param claim - The chart result.
 * @returns True when it passed the agreement box with Yes.
 */
function neededAgreement(claim: DoneWalk): boolean {
  return claim.path.some((step) => step.boxId === AGREEMENT_BOX && step.answer);
}

/**
 * Lists who has to agree before an adult can claim the child.
 * @param h - The household's answers.
 * @param claimant - The adult claiming.
 * @param claim - Their chart result.
 * @returns The parents who would win the tiebreaker against them; empty when no agreement is needed.
 * @throws {NeedsHouseholdAnswer} When an answer is still needed.
 */
function agreementNeeded(h: HouseholdReader, claimant: Adult, claim: DoneWalk): Claimant[] {
  if (!neededAgreement(claim)) return [];
  const parents: Claimant[] = ['parent', 'other'];
  return parents.filter((who) => who !== claimant && couldClaim(h, who, claimant));
}
