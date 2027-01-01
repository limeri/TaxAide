import type { BenefitId } from '../benefits/benefit';
import type { DoneWalk } from '../interview/walk';
import { YES } from '../model/choices';
import type { Adult, HouseholdFactId } from './householdFacts';
import type { HouseholdReader } from './householdReader';
import type { Claimant } from './householdRules';

/** What the household's answers lead to: the next question, or every choice of who claims the child. */

/** An adult's filing status, as shown on the results page. */
export type FilingStatus = 'Married filing jointly' | 'Married filing separately' | 'Head of household' | 'Qualifying surviving spouse' | 'Single';

/** One adult's side of a choice: how they file, and their chart result for the child. */
export interface AdultResult {
  readonly status: FilingStatus;
  readonly claim: DoneWalk;
}

/** One choice of who claims the child, and what each adult gets under it. */
export interface Choice {
  readonly claimant: Adult;
  /** Who has to agree first, because they would win the tiebreaker. */
  readonly needsAgreementFrom: readonly Claimant[];
  readonly parent: AdultResult;
  readonly grandparent: AdultResult;
}

/** A choice the rules don't allow, with the claimant's chart result to explain why. */
export interface RuledOut {
  readonly claimant: Adult;
  readonly claim: DoneWalk;
}

/** Whether the other parent can claim the child, and how. */
export interface OtherParentResult {
  readonly outcome: 'no' | 'ifParentAgrees' | 'yes' | 'byRelease';
  readonly claim: DoneWalk;
}

/** A household question still needs an answer. */
export interface HouseholdAsk {
  readonly kind: 'ask';
  readonly fact: HouseholdFactId;
  readonly used: readonly HouseholdFactId[];
}

/** Every choice has been worked out. */
export interface HouseholdDone {
  readonly kind: 'done';
  /** The grandparent's chart result for claiming the parent; the same under every choice. */
  readonly parentAsDependent: DoneWalk;
  readonly choices: readonly Choice[];
  readonly ruledOut: readonly RuledOut[];
  /** Undefined when there is no other parent, or the parents file jointly. */
  readonly otherParent: OtherParentResult | undefined;
  readonly used: readonly HouseholdFactId[];
}

export type HouseholdWalk = HouseholdAsk | HouseholdDone;

/** The benefits that show a claim is worth making; the medical deduction alone doesn't use the child. */
const CLAIM_BENEFITS: readonly BenefitId[] = [
  'dependentChild', 'dependentRelative', 'headOfHousehold', 'survivingSpouse', 'childCare', 'childTaxCredit', 'otherDependents', 'earnedIncome',
];

/**
 * Checks one benefit in a chart result.
 * @param claim - The chart result.
 * @param benefit - The benefit.
 * @returns True when it is YES.
 */
export function gets(claim: DoneWalk, benefit: BenefitId): boolean {
  return claim.verdicts.some((v) => v.benefit === benefit && v.verdict === YES);
}

/**
 * Checks whether a chart result makes someone the taxpayer's dependent.
 * @param claim - The chart result.
 * @returns True for a dependent child or relative.
 */
export function isDependent(claim: DoneWalk): boolean {
  return gets(claim, 'dependentChild') || gets(claim, 'dependentRelative');
}

/**
 * Checks whether a claim gives the taxpayer anything for the person.
 * @param claim - The chart result.
 * @returns True when at least one benefit that uses the person is YES.
 */
export function isWorthClaiming(claim: DoneWalk): boolean {
  return CLAIM_BENEFITS.some((benefit) => gets(claim, benefit));
}

/**
 * Works out an adult's filing status from their marriage answers and the results for everyone they might claim.
 * @param h - The household's answers.
 * @param who - The adult.
 * @param claims - The adult's chart results.
 * @returns The filing status.
 * @throws {NeedsHouseholdAnswer} When the marriage answers haven't been given yet.
 */
export function filingStatus(h: HouseholdReader, who: Adult, claims: readonly DoneWalk[]): FilingStatus {
  const married = h.yes(`${who}Married`);
  if (married && h.yes(`${who}FilesJointly`)) return 'Married filing jointly';
  if (claims.some((claim) => gets(claim, 'survivingSpouse'))) return 'Qualifying surviving spouse';
  if (claims.some((claim) => gets(claim, 'headOfHousehold'))) return 'Head of household';
  return married ? 'Married filing separately' : 'Single';
}
