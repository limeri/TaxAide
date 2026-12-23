import { isThirteenOrYounger, isUnder17 } from './ages';
import type { AnswerReader } from './answers';
import { MonthsTogether, YES } from './choices';
import { isChildStepchildOrFosterChild, isYourChild, isYourDescendant } from './relationships';
import { livedOverHalfYear } from './residency';

/**
 * Answers that earlier answers already settle. Each one asks its question only when they don't;
 * otherwise it records the worked-out answer, which the answer list marks with an asterisk. Pressing a
 * worked-out answer there asks the question, and the person's answer is used instead.
 */

/**
 * Checks whether the taxpayer is married and filing a joint return.
 * @param a - Reads the answers.
 * @returns True on a joint return.
 * @throws {NeedsAnswer} When the marriage or filing answers aren't given yet.
 */
export function filesJointly(a: AnswerReader): boolean {
  return a.yes('tpMarried') && a.yes('filingJointly');
}

/**
 * Reads how many months the dependent lived with you. Box 2 already found that a child you are adopting
 * lived with you all year, so then it is worked out as 12.
 * @param a - Reads the answers.
 * @returns A MonthsTogether value.
 * @throws {NeedsAnswer} When the months haven't been answered and can't be worked out.
 */
export function monthsWithYou(a: AnswerReader): string {
  if (a.known('adopting') === YES) return a.infer('monthsWithYou', MonthsTogether.twelve);
  return a.value('monthsWithYou');
}

/**
 * Works out whether you (or your spouse, on a joint return) are the dependent's parent: their son, daughter
 * or adopted child.
 * @param a - Reads the answers.
 * @returns True when you are a parent.
 * @throws {NeedsAnswer} When the relationship hasn't been answered yet.
 */
export function youAreParent(a: AnswerReader): boolean {
  return a.inferYes('youAreParent', isYourChild(a.value('relationship')));
}

/**
 * Box 22: works out whether you are the dependent's parent, stepparent or foster parent.
 * @param a - Reads the answers.
 * @returns True for a parent, stepparent or foster parent.
 * @throws {NeedsAnswer} When the relationship hasn't been answered yet.
 */
export function youAreParentStepparentOrFoster(a: AnswerReader): boolean {
  return a.inferYes('parentStepparentOrFoster', isChildStepchildOrFosterChild(a.value('relationship')));
}

/**
 * Box 10: whether the dependent is older than you. A child, stepchild or grandchild never is, and anyone 16 or
 * younger is taken not to be, since a taxpayer who can claim a dependent nearly always is older; none of them
 * is asked. For the rare exception, the worked-out answer can be pressed in the answer list and answered.
 * @param a - Reads the answers.
 * @returns True when the dependent is older than you (or the same age).
 * @throws {NeedsAnswer} When the relationship, the age, or the question itself hasn't been answered yet.
 */
export function olderThanYou(a: AnswerReader): boolean {
  if (isYourDescendant(a.value('relationship')) || isUnder17(a.value('depAge'))) {
    return a.inferYes('olderThanYou', false);
  }
  return a.yes('olderThanYou');
}

/**
 * Boxes 20 and 39: whether you are the noncustodial parent. Only a parent can be, so no one else is asked.
 * @param a - Reads the answers.
 * @returns True when you are the noncustodial parent.
 * @throws {NeedsAnswer} When the relationship, or the question itself, hasn't been answered yet.
 */
export function noncustodialParent(a: AnswerReader): boolean {
  if (!youAreParent(a)) return a.inferYes('noncustodialParent', false);
  return a.yes('noncustodialParent');
}

/**
 * Box 30: whether the parents file separate returns. A parent who isn't filing jointly is, so isn't asked.
 * @param a - Reads the answers.
 * @returns True when the parents file separately.
 * @throws {NeedsAnswer} When an answer it needs hasn't been given yet.
 */
export function parentsFileSeparately(a: AnswerReader): boolean {
  if (youAreParent(a) && !filesJointly(a)) return a.inferYes('parentsFileSeparately', true);
  return a.yes('parentsFileSeparately');
}

/**
 * Boxes 31 and 43: whether a parent had custody for over half the year. A parent the child lived with for
 * 7 months or more did, so isn't asked. Anyone else is, since a parent may have lived in the same home.
 * @param a - Reads the answers.
 * @returns True when the parents had custody for over half the year.
 * @throws {NeedsAnswer} When an answer it needs hasn't been given yet.
 */
export function inParentsCustody(a: AnswerReader): boolean {
  if (youAreParent(a) && livedOverHalfYear(monthsWithYou(a))) return a.inferYes('inParentsCustody', true);
  return a.yes('inParentsCustody');
}

/**
 * Tiebreaker rule 2: parents on one joint return are "you and your spouse", so two competing parents never are.
 * @param a - Records the worked-out answer.
 * @returns Always false.
 */
export function competingParentsFileTogether(a: AnswerReader): boolean {
  return a.inferYes('parentsFileTogether', false);
}

/**
 * Whether the dependent was married. Someone known to be 13 or younger isn't asked. Some Chart 2 paths never
 * ask the age, so there it asks as usual.
 * @param a - Reads the answers.
 * @returns True when the dependent was married.
 * @throws {NeedsAnswer} When the question hasn't been answered and can't be worked out.
 */
export function dependentMarried(a: AnswerReader): boolean {
  if (knownToBeYoung(a)) return a.inferYes('depMarried', false);
  return a.yes('depMarried');
}

/**
 * Whether the dependent files a joint return. Someone known to be 13 or younger isn't asked.
 * @param a - Reads the answers.
 * @returns True when the dependent files a joint return.
 * @throws {NeedsAnswer} When the question hasn't been answered and can't be worked out.
 */
export function dependentFilesJointly(a: AnswerReader): boolean {
  if (knownToBeYoung(a)) return a.inferYes('depFilesJointly', false);
  return a.yes('depFilesJointly');
}

/**
 * Checks whether the dependent's age is known and is 13 or younger, without asking the age.
 * @param a - Reads the answers.
 * @returns True when the age was given and is 13 or younger.
 */
function knownToBeYoung(a: AnswerReader): boolean {
  const age = a.known('depAge');
  return age !== undefined && isThirteenOrYounger(age);
}
