import type { AnswerReader } from './answers';
import { LivedLonger } from './choices';

/**
 * Chart 1, box 17: applies the tiebreaker rules (page 7) one question at a time instead of asking
 * whether you would win. Rule 5 (a parent who could claim the child but doesn't) is handled by
 * boxes 18, 22 and 24, which ask whether the winner lets you claim the child.
 */
export function winsTiebreaker(a: AnswerReader): boolean {
  const youAreParent = a.yes('youAreParent');
  if (youAreParent !== a.yes('otherClaimantIsParent')) return youAreParent; // Rule 1: only one is a parent.
  if (!youAreParent) return a.yes('agiHighest'); // Rule 4: no parent, so the highest AGI wins.
  if (a.yes('parentsFileTogether')) return true; // Rule 2: the parents file one joint return.
  return winsBetweenParents(a); // Rule 3.
}

/** Rule 3: the parent the child lived with longer wins; for equal time, the higher AGI wins. */
function winsBetweenParents(a: AnswerReader): boolean {
  const livedLonger = a.value('livedLongerWith');
  if (livedLonger === LivedLonger.same) return a.yes('agiHigherThanOtherParent');
  return livedLonger === LivedLonger.withYou;
}
