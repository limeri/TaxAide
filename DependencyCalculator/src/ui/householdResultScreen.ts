import { BENEFITS, type BenefitId } from '../benefits/benefit';
import type { Verdict } from '../benefits/verdicts';
import { isDependent, type Choice, type HouseholdDone, type OtherParentResult, type RuledOut } from '../household/householdResult';
import type { Adult } from '../household/householdFacts';
import { claimDetails, type HouseholdDetails, type Person } from '../household/householdText';
import type { DoneWalk } from '../interview/walk';
import { fillText } from '../model/text';
import { benefitExplanation, pathReasons, section, VERDICT_WORD } from './benefitDetails';
import { button, h } from './dom';
import type { HouseholdActions } from './householdView';
import type { Popup } from './popup';

/** The household results: who can claim the child, and what each adult gets under each choice, side by side. */

/** What the results screen needs from the household view. */
export interface HouseholdTools {
  readonly details: HouseholdDetails;
  readonly actions: HouseholdActions;
  readonly popup: Popup;
  fill(text: string): string;
}

const ADULTS: readonly Adult[] = ['parent', 'grandparent'];

const CAUTION =
  'Other rules can still keep someone from getting a benefit. Check the other requirements for each one. This is not tax advice.';

/** What the results say about the other parent. */
const OTHER_PARENT_TEXT: Record<OtherParentResult['outcome'], string> = {
  no: 'The other parent can\'t claim {child}.',
  ifParentAgrees: 'The other parent can claim {child} as a dependent, but only if {parent} agrees and no one else claims {child}.',
  yes: 'The other parent can claim {child} as a dependent, and has first right over {parent}.',
  byRelease: 'The other parent can claim {child} as a dependent, with the Child Tax Credit or Credit for Other Dependents, through ' +
    'Form 8332 or a decree. The choices below are for the benefits that stay in the home.',
};

/**
 * Builds the household results screen.
 * @param done - The finished choices.
 * @param tools - Names, text filling, the pop-up and the actions.
 * @returns The screen.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function householdResultScreen(done: HouseholdDone, tools: HouseholdTools): HTMLElement {
  return h('section', { class: 'screen result household' },
    h('p', { class: 'context', text: 'Result' }),
    h('h2', { text: tools.fill('Who can claim {child}'), attrs: { tabindex: '-1' } }),
    nobodyBanner(done, tools),
    parentLine(done.parentAsDependent, tools),
    done.otherParent ? personLine(OTHER_PARENT_TEXT[done.otherParent.outcome], done.otherParent.claim, 'other', 'child', tools) : null,
    ...done.ruledOut.map((ruledOut) => ruledOutLine(ruledOut, tools)),
    done.choices.length ? choiceTable(done.choices, tools) : null,
    ...notes(done).map((note) => h('p', { class: 'note', text: tools.fill(note) })),
    h('p', { class: 'caution', text: CAUTION }),
    h('nav', { class: 'screen-nav' },
      button('Print', tools.actions.print, 'button primary'),
      button('Check another child', tools.actions.nextChild),
      button('Back', tools.actions.back),
      button('Start over', tools.actions.startOver)));
}

/**
 * Warns when no one at all can claim the child as a dependent.
 * @param done - The finished choices.
 * @param tools - Fills text.
 * @returns The warning, or null when someone can.
 * @throws {Error} When the tax year isn't supported.
 */
function nobodyBanner(done: HouseholdDone, tools: HouseholdTools): HTMLElement | null {
  const claims = [...done.choices.flatMap((c) => [c.parent.claim, c.grandparent.claim]), ...(done.otherParent ? [done.otherParent.claim] : [])];
  if (claims.some(isDependent)) return null;
  return h('p', { class: 'caution', text: tools.fill('Nobody in these questions can claim {child} as a dependent.') });
}

/**
 * Says whether the grandparent can claim the parent, which is the same under every choice.
 * @param claim - The grandparent's chart result for the parent.
 * @param tools - Fills text and opens the explanation.
 * @returns The line.
 * @throws {Error} When the tax year isn't supported.
 */
function parentLine(claim: DoneWalk, tools: HouseholdTools): HTMLElement {
  const text = isDependent(claim)
    ? '{Grandparent} can claim {parent} as a dependent, so {parent} can\'t claim {child} as one if {grandparent} has to file.'
    : '{Grandparent} can\'t claim {parent} as a dependent.';
  return personLine(text, claim, 'grandparent', 'parent', tools);
}

/**
 * Says that an adult can't claim the child.
 * @param ruledOut - The adult and their chart result.
 * @param tools - Fills text and opens the explanation.
 * @returns The line.
 * @throws {Error} When the tax year isn't supported.
 */
function ruledOutLine({ claimant, claim }: RuledOut, tools: HouseholdTools): HTMLElement {
  const name = claimant === 'parent' ? '{Parent}' : '{Grandparent}';
  return personLine(`${name} can't claim {child} for any of these benefits.`, claim, claimant, 'child', tools);
}

/**
 * Builds one sentence about a claim, with a button that shows its benefits and reasons.
 * @param text - The sentence, with placeholders.
 * @param claim - The chart result behind it.
 * @param taxpayer - Who claims.
 * @param dependent - Who is claimed.
 * @param tools - Fills text and opens the explanation.
 * @returns The line.
 * @throws {Error} When the tax year isn't supported.
 */
function personLine(text: string, claim: DoneWalk, taxpayer: Person, dependent: Person, tools: HouseholdTools): HTMLElement {
  const sentence = tools.fill(text);
  const fill = (line: string) => fillText(line, claimDetails(taxpayer, dependent, tools.details));
  const reasons = pathReasons(claim.path);
  // The other parent's own tax facts weren't asked, so their benefits aren't listed.
  const benefits = taxpayer === 'other' ? [] : claim.verdicts.filter((v) => v.verdict !== 'no')
    .map((v) => `${BENEFITS.find((b) => b.id === v.benefit)!.label}: ${VERDICT_WORD[v.verdict]}`);
  const show = () => tools.popup.show(sentence, h('div', {},
    h('p', { class: 'hint', text: fill(`In this explanation, "you" means {tp}. ${claim.resultLabel}.`) }),
    section('Why', reasons.length ? reasons : ['Every test along the way was met.'], { fill }),
    section('Benefits', benefits, { fill })));
  return h('p', { class: 'person-line' }, sentence + ' ', button('Why?', show, 'button small screen-only'));
}

/**
 * Builds the side-by-side table: how each adult files, then who gets each of the 11 benefits.
 * @param choices - The choices the rules allow.
 * @param tools - Fills text and opens explanations.
 * @returns The table.
 * @throws {Error} When the tax year isn't supported.
 */
function choiceTable(choices: readonly Choice[], tools: HouseholdTools): HTMLElement {
  const filing = ADULTS.map((who) => h('tr', {}, rowHead(tools.fill(who === 'parent' ? '{Parent} files' : '{Grandparent} files')),
    ...choices.map((choice) => h('td', { text: choice[who].status }))));
  const benefits = BENEFITS.map(({ id, label }) => h('tr', {}, rowHead(label),
    ...choices.map((choice) => h('td', {}, benefitCell(choice, id, label, tools)))));
  return h('table', { class: 'choices' },
    h('thead', {}, h('tr', {}, h('td', {}), ...choices.map((choice) => columnHead(choice, tools)))),
    h('tbody', {}, ...filing, ...benefits));
}

function rowHead(text: string): HTMLElement {
  return h('th', { text, attrs: { scope: 'row' } });
}

/**
 * Builds a column's heading, with whose agreement the choice needs.
 * @param choice - The choice.
 * @param tools - Fills text.
 * @returns The heading.
 * @throws {Error} When the tax year isn't supported.
 */
function columnHead(choice: Choice, tools: HouseholdTools): HTMLElement {
  const agreement = choice.needsAgreementFrom.map((who) => tools.fill(`{${who}}`)).join(' and ');
  return h('th', { attrs: { scope: 'col' } }, h('span', { text: tools.fill(`If {${choice.claimant}} claims {child}`) }),
    agreement ? h('span', { class: 'agreement', text: `Needs agreement from ${agreement}` }) : null);
}

/**
 * Builds one cell: who gets the benefit, as a button that explains it for both adults.
 * @param choice - The column's choice.
 * @param benefit - The row's benefit.
 * @param label - The benefit's name.
 * @param tools - Fills text and opens the explanation.
 * @returns The cell's button.
 * @throws {Error} When the tax year isn't supported.
 */
function benefitCell(choice: Choice, benefit: BenefitId, label: string, tools: HouseholdTools): HTMLElement {
  const verdicts = ADULTS.map((who) => ({ who, claim: choice[who].claim, verdict: choice[who].claim.verdicts.find((v) => v.benefit === benefit)! }));
  const names = verdicts.filter(({ verdict }) => verdict.verdict !== 'no')
    .map(({ who, verdict }) => tools.fill(`{${who === 'parent' ? 'Parent' : 'Grandparent'}}`) + (verdict.verdict === 'maybe' ? ' (maybe)' : ''));
  const explain = () => tools.popup.show(`${label}: ${tools.fill(`if {${choice.claimant}} claims {child}`)}`, ...verdicts.flatMap(({ who, claim, verdict }) => {
    const fill = (text: string) => fillText(text, claimDetails(who, 'child', tools.details), choice[who].status === 'Married filing jointly');
    return [h('h3', { text: fill(`{Tp}: ${VERDICT_WORD[verdict.verdict]}`) }),
      h('p', { class: 'hint', text: fill(`"You" means {tp}. ${claim.resultLabel}.`) }), benefitExplanation(verdict, claim.path, { fill })];
  }));
  const overall: Verdict = verdicts.some((v) => v.verdict.verdict === 'yes') ? 'yes' : names.length ? 'maybe' : 'no';
  return button(names.join(', ') || 'Nobody', explain, `cell ${overall}`);
}

/**
 * Picks the notes that apply to these results.
 * @param done - The finished choices.
 * @returns The notes, with placeholders.
 */
function notes(done: HouseholdDone): string[] {
  const eicChoices = done.choices.filter((choice) =>
    ADULTS.some((who) => choice[who].claim.verdicts.some((v) => v.benefit === 'earnedIncome' && v.verdict === 'yes')));
  const separate = ADULTS.some((who) => done.choices.some((choice) => choice[who].status === 'Married filing separately'));
  return [
    ...(eicChoices.length > 1 ? ['EIC gets smaller as income rises, so the amounts may be very different. Prepare the returns both ways and compare.'] : []),
    ...(separate ? ['Filing separately: a joint return may allow more credits. If one spouse itemizes, the other can\'t take the standard ' +
      'deduction, and community property states may split income.'] : []),
  ];
}
