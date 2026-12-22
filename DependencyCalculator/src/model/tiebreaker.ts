import type { AnswerReader } from './answers';
import { LivedLonger } from './choices';
import { competingParentsFileTogether, youAreParent } from './inferredAnswers';

/** Chart 1, box 17: the tiebreaker rules (page 7), applied one question at a time. */

/**
 * Applies the tiebreaker rules instead of asking whether you would win.
 * Rule 2 (parents filing one joint return) is never asked: those parents are "you and your spouse",
 * one claimant. Rule 5 (a parent who could claim the child but doesn't) is boxes 18, 22 and 24.
 * @param a - Reads the answers.
 * @returns True when you (or your spouse) win the tiebreaker.
 * @throws {NeedsAnswer} When a rule needs an answer not given yet.
 */
export function winsTiebreaker(a: AnswerReader): boolean {
  const parent = youAreParent(a);
  if (parent !== a.yes('otherClaimantIsParent')) return parent; // Rule 1: only one is a parent.
  if (!parent) return a.yes('agiHighest'); // Rule 4: no parent, so the highest AGI wins.
  if (competingParentsFileTogether(a)) return true; // Rule 2 (always No here).
  return winsBetweenParents(a); // Rule 3.
}

/**
 * Rule 3: the parent the child lived with longer wins; for equal time, the higher AGI wins.
 * @param a - Reads the answers.
 * @returns True when you are the winning parent.
 * @throws {NeedsAnswer} When residency or AGI hasn't been answered yet.
 */
function winsBetweenParents(a: AnswerReader): boolean {
  const livedLonger = a.value('livedLongerWith');
  if (livedLonger === LivedLonger.same) return a.yes('agiHigherThanOtherParent');
  return livedLonger === LivedLonger.withYou;
}
