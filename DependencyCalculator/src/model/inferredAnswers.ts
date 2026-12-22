import { isThirteenOrYounger } from './ages';
import type { AnswerReader } from './answers';
import { MonthsTogether, YES } from './choices';
import { isChildStepchildOrFosterChild, isYourChild, isYourDescendant } from './relationships';
import { livedOverHalfYear } from './residency';

/**
 * Answers that earlier answers already settle. Each one asks its question only when they don't;
 * otherwise it records the worked-out answer, which the answer list marks with an asterisk.
 */

export function filesJointly(a: AnswerReader): boolean {
  return a.yes('tpMarried') && a.yes('filingJointly');
}

/** Box 2 already found that a child you are adopting lived with you all year. */
export function monthsWithYou(a: AnswerReader): string {
  if (a.known('adopting') === YES) return a.infer('monthsWithYou', MonthsTogether.twelve);
  return a.value('monthsWithYou');
}

/** You (or your spouse, on a joint return) are the son's, daughter's or adopted child's parent. */
export function youAreParent(a: AnswerReader): boolean {
  return a.inferYes('youAreParent', isYourChild(a.value('relationship')));
}

/** Box 22: a parent, stepparent or foster parent. */
export function youAreParentStepparentOrFoster(a: AnswerReader): boolean {
  return a.inferYes('parentStepparentOrFoster', isChildStepchildOrFosterChild(a.value('relationship')));
}

/** Box 10: a child, stepchild or grandchild is never older than you. */
export function olderThanYou(a: AnswerReader): boolean {
  if (isYourDescendant(a.value('relationship'))) return a.inferYes('olderThanYou', false);
  return a.yes('olderThanYou');
}

/** Boxes 20 and 39: only a parent can be the noncustodial parent. */
export function noncustodialParent(a: AnswerReader): boolean {
  if (!youAreParent(a)) return a.inferYes('noncustodialParent', false);
  return a.yes('noncustodialParent');
}

/** Box 30: a parent who isn't filing jointly is filing separately from the other parent. */
export function parentsFileSeparately(a: AnswerReader): boolean {
  if (youAreParent(a) && !filesJointly(a)) return a.inferYes('parentsFileSeparately', true);
  return a.yes('parentsFileSeparately');
}

/**
 * Boxes 31 and 43: a parent the child lived with for 7 months or more had custody for over half the year.
 * Anyone else is still asked, since a parent may have lived in the same home.
 */
export function inParentsCustody(a: AnswerReader): boolean {
  if (youAreParent(a) && livedOverHalfYear(monthsWithYou(a))) return a.inferYes('inParentsCustody', true);
  return a.yes('inParentsCustody');
}

/** Tiebreaker rule 2: parents on one joint return are "you and your spouse", so two competing parents never are. */
export function competingParentsFileTogether(a: AnswerReader): boolean {
  return a.inferYes('parentsFileTogether', false);
}

/** Someone 13 or younger is never asked about marriage. Some Chart 2 paths never ask the age, so it asks as usual. */
export function dependentMarried(a: AnswerReader): boolean {
  if (knownToBeYoung(a)) return a.inferYes('depMarried', false);
  return a.yes('depMarried');
}

/** Someone 13 or younger is never asked about a joint return. */
export function dependentFilesJointly(a: AnswerReader): boolean {
  if (knownToBeYoung(a)) return a.inferYes('depFilesJointly', false);
  return a.yes('depFilesJointly');
}

function knownToBeYoung(a: AnswerReader): boolean {
  const age = a.known('depAge');
  return age !== undefined && isThirteenOrYounger(age);
}
