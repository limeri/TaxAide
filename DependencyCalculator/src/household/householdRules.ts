import { isStudentAge, isThirteenOrYounger, isUnder19 } from '../model/ages';
import { MonthsTogether, Relationship } from '../model/choices';
import { livedOverHalfYear } from '../model/residency';
import { Who, type Adult } from './householdFacts';
import type { HouseholdReader } from './householdReader';

/**
 * Facts about the household that its answers settle, shared by the translations for every adult.
 * Each takes the household's answers, returns what it names, and throws NeedsHouseholdAnswer when an answer
 * it needs hasn't been given yet.
 */
type Rule = (h: HouseholdReader) => boolean;

/** Someone who could claim the child. */
export type Claimant = Adult | 'other';

/** What one claim is worked out under: who is taken to claim the child, and whether the parent is a dependent. */
export interface ClaimContext {
  readonly chosen: Claimant;
  readonly parentIsDependent: boolean;
}

const MONTH_ORDER: readonly string[] = [MonthsTogether.none, MonthsTogether.from1to6, MonthsTogether.from7to11, MonthsTogether.twelve];

/** The parent files a joint return. */
export const parentFilesJointly: Rule = (h) => h.yes('parentMarried') && h.yes('parentFilesJointly');

/** The child's other parent is the parent's spouse. */
const otherIsSpouse: Rule = (h) => h.yes('parentMarried') && h.value('otherParent') === Who.spouse;

/** There is another parent, on a separate return, who might claim the child. */
export const hasOtherParent: Rule = (h) =>
  h.value('otherParent') !== Who.none && !(otherIsSpouse(h) && parentFilesJointly(h));

/** The parents were divorced, legally separated, or apart for the last six months. */
const parentsApart: Rule = (h) => {
  if (!hasOtherParent(h)) return false;
  return otherIsSpouse(h) ? h.yes('parentSpouseApart') : h.yes('parentsLivedApart');
};

/** The same, or the parents have a written separation agreement (Chart 1, box 41). */
export const parentsSeparated: Rule = (h) =>
  parentsApart(h) || (hasOtherParent(h) && otherIsSpouse(h) && h.yes('parentSeparationAgreement'));

/** The parent is young enough, a student, or disabled: the age test for the grandparent's qualifying child. */
const parentPassesAgeTest: Rule = (h) =>
  isUnder19(h.value('parentAge')) || (isStudentAge(h.value('parentAge')) && h.yes('parentStudent')) || h.yes('parentDisabled');

/** The child passes the qualifying child age test. */
const childPassesAgeTest: Rule = (h) =>
  isUnder19(h.value('childAge')) || (isStudentAge(h.value('childAge')) && h.yes('childStudent')) || h.yes('childDisabled');

/** The child is married; nobody 13 or younger is asked. */
export const childMarried: Rule = (h) => !isThirteenOrYounger(h.value('childAge')) && h.yes('childMarried');

/** The child files a joint return. */
export const childFilesJointly: Rule = (h) => childMarried(h) && h.yes('childFilesJointly');

/** The child meets all five qualifying child tests for an adult the child lived with for over half the year. */
export const childPassesOtherTests: Rule = (h) =>
  childPassesAgeTest(h) && h.value('childSupporter') !== Who.self && !childFilesJointly(h);

/**
 * Checks whether the child could be one claimant's qualifying child under box 16: old enough to count, with them
 * for over half the year, and the claimant files. Someone taken to claim the child is taken to file.
 * @param h - The household's answers.
 * @param who - The possible claimant.
 * @param chosen - Who is taken to claim the child.
 * @returns True when the child could be theirs.
 * @throws {NeedsHouseholdAnswer} When an answer it needs hasn't been given yet.
 */
export function couldClaim(h: HouseholdReader, who: Claimant, chosen: Claimant): boolean {
  if (who === 'other' && !hasOtherParent(h)) return false;
  if (!livedOverHalfYear(monthsWith(h, who)) || !childPassesAgeTest(h)) return false;
  return who === chosen || h.yes(who === 'other' ? 'otherParentMustFile' : `${who}MustFile`);
}

/**
 * Reads how long the child lived with one claimant.
 * @param h - The household's answers.
 * @param who - The claimant.
 * @returns A MonthsTogether value.
 * @throws {NeedsHouseholdAnswer} When it hasn't been answered yet.
 */
export function monthsWith(h: HouseholdReader, who: Claimant): string {
  if (who === 'other') return h.value('childMonthsWithOther');
  return h.value(who === 'parent' ? 'childMonthsWithParent' : 'childMonthsWithGrandparent');
}

/**
 * Works out which parent the child lived with longer, asking only when the month ranges are the same.
 * @param h - The household's answers.
 * @returns Who.parent, Who.other or Who.same.
 * @throws {NeedsHouseholdAnswer} When an answer it needs hasn't been given yet.
 */
export function livedLongerWith(h: HouseholdReader): string {
  const difference = MONTH_ORDER.indexOf(monthsWith(h, 'parent')) - MONTH_ORDER.indexOf(monthsWith(h, 'other'));
  if (difference === 0) return h.value('livedLongerWith');
  return difference > 0 ? Who.parent : Who.other;
}

/**
 * Checks whether one of the parents is the noncustodial parent: the parents live apart, and the child spent fewer
 * nights with this one (or the same, and this one has the lower AGI).
 * @param h - The household's answers.
 * @param who - The parent, or the other parent.
 * @returns True when that parent is the noncustodial parent.
 * @throws {NeedsHouseholdAnswer} When an answer it needs hasn't been given yet.
 */
export function isNoncustodial(h: HouseholdReader, who: 'parent' | 'other'): boolean {
  if (!parentsSeparated(h)) return false;
  const longer = livedLongerWith(h);
  const custodial = longer !== Who.same ? longer : h.yes('parentAgiAboveOther') ? Who.parent : Who.other;
  return custodial !== who;
}

/** A parent had custody for over half the year; asked only when neither parent's own months settle it. */
export const inParentsCustody: Rule = (h) =>
  livedOverHalfYear(monthsWith(h, 'parent')) || (hasOtherParent(h) && livedOverHalfYear(monthsWith(h, 'other'))) ||
  h.yes('childInParentsCustody');

/** The grandparent's AGI is higher than that of each parent who could claim the child (tiebreaker rules 4 and 5). */
export const grandparentAgiHighest: Rule = (h) =>
  (!couldClaim(h, 'parent', 'grandparent') || h.yes('grandparentAgiAboveParent')) &&
  (!couldClaim(h, 'other', 'grandparent') || h.yes('grandparentAgiAboveOther'));

/**
 * Checks whether the parent is the grandparent's qualifying child for EIC (Pub 596, rule 10). Support doesn't count,
 * and a married parent is one only when the grandparent can claim them as a dependent.
 * @param h - The household's answers.
 * @param parentIsDependent - Whether the grandparent can claim the parent.
 * @returns True when the parent can't claim EIC for this reason.
 * @throws {NeedsHouseholdAnswer} When an answer it needs hasn't been given yet.
 */
export function parentIsQualifyingChildForEic(h: HouseholdReader, parentIsDependent: boolean): boolean {
  if (parentFilesJointly(h) || h.value('parentRelationship') === Relationship.inLaw) return false;
  if (h.yes('parentMarried') && !parentIsDependent) return false;
  return parentPassesAgeTest(h) && livedOverHalfYear(h.value('parentMonthsWithGrandparent')) && h.yes('grandparentMustFile');
}
