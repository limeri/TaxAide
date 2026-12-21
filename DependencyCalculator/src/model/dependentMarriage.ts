import { isThirteenOrYounger } from './ages';
import type { AnswerReader } from './answers';

/**
 * The dependent's marriage and joint return. Neither question is asked once the dependent is known to be
 * 13 or younger; where the age hasn't been asked (some Chart 2 paths), the question is asked as usual.
 */
export function dependentFilesJointly(a: AnswerReader): boolean {
  return !knownToBeYoung(a) && a.yes('depFilesJointly');
}

export function dependentMarried(a: AnswerReader): boolean {
  return !knownToBeYoung(a) && a.yes('depMarried');
}

function knownToBeYoung(a: AnswerReader): boolean {
  const age = a.known('depAge');
  return age !== undefined && isThirteenOrYounger(age);
}
