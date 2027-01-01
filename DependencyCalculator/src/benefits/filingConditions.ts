import { Citizenship } from '../model/choices';
import type { AnswerReader } from '../model/answers';
import { filesJointly, monthsWithYou } from '../model/inferredAnswers';
import { isChildOrStepchild, isChildStepchildOrFosterChild } from '../model/relationships';
import { livedAllYear } from '../model/residency';
import { fail, PASS, requireYes, type Condition } from './check';

/** Conditions about the taxpayer's marriage, filing status and home. Each follows the Condition contract (check.ts). */

/**
 * Checks whether the taxpayer was married at the end of the year.
 * @param a - Reads the answers.
 * @returns True when married.
 * @throws {NeedsAnswer} When the marriage question hasn't been answered yet.
 */
export function isMarried(a: AnswerReader): boolean {
  return a.yes('tpMarried');
}

export { filesJointly };

/** Head of household and QSS: you paid more than half the cost of keeping up the home. */
export const paidHomeCost = requireYes('paidOverHalfHomeCost', 'You did not pay more than half the cost of keeping up your home.');

/** Footnotes 1 and 4: who can file head of household while married. */
export const headOfHouseholdMarriage: Condition = (a) => {
  if (!isMarried(a)) return PASS;
  if (a.yes('filingJointly')) return fail('You are filing a joint return, so head of household does not apply.');
  if (a.yes('spouseNonresidentAlien')) return PASS;
  if (isChildStepchildOrFosterChild(a.value('relationship')) && a.yes('livedApartFromSpouse')) return PASS;
  return fail(
    'You are married. You can file as head of household only if your spouse was a nonresident alien, ' +
      'or if {dep} is your child, stepchild or foster child and you lived apart from your spouse for the last six months of the year.',
  );
};

/** Box 12: head of household only if not married or married to a nonresident alien. */
export const headOfHouseholdMarriageBox12: Condition = (a) => {
  if (!isMarried(a)) return PASS;
  if (a.yes('filingJointly')) return fail('You are filing a joint return, so head of household does not apply.');
  return a.yes('spouseNonresidentAlien') ? PASS : fail('You are married, and your spouse was not a nonresident alien.');
};

/** Footnote 2 and page 6: qualifying surviving spouse. */
export const survivingSpouse: Condition = (a) => {
  if (isMarried(a)) return fail('You were married at the end of the year, so qualifying surviving spouse does not apply.');
  if (!a.yes('spouseDiedRecently')) return fail('This needs a spouse who died in {deathYears}, and no remarriage.');
  if (!isChildOrStepchild(a.value('relationship'))) return fail('This needs your child or stepchild, and {dep} is not.');
  if (!livedAllYear(monthsWithYou(a))) return fail('This needs {dep} to have lived with you all year.');
  return PASS;
};

/** Education credits are not allowed when married filing separately (filing HOH instead is fine). */
export const notMarriedFilingSeparately: Condition = (a) => {
  if (!isMarried(a) || a.yes('filingJointly')) return PASS;
  const canFileHoh = headOfHouseholdMarriage(a).outcome === 'pass' && a.yes('paidOverHalfHomeCost');
  return canFileHoh ? PASS : fail('Education credits are not allowed when married filing separately.');
};

/** Page 5: a married taxpayer needs a joint return for the care credit, with one exception. */
export const careCreditFiling: Condition = (a) => {
  if (!isMarried(a) || a.yes('filingJointly')) return PASS;
  if (a.yes('livedApartFromSpouse') && a.yes('paidOverHalfHomeCost')) return PASS;
  return fail(
    'You are married, so you must file a joint return, unless you lived apart from your spouse for the last ' +
      'six months of the year and paid more than half the cost of the home.',
  );
};

/** Page 5: EIC while married filing separately. */
export const earnedIncomeFiling: Condition = (a) => {
  if (!isMarried(a) || a.yes('filingJointly') || a.yes('livedApartFromSpouse') || a.yes('separationAgreement')) return PASS;
  return fail(
    'You are married filing separately. EIC is allowed only if you lived apart from your spouse for the last six months ' +
      'of the year, or have a separation decree or agreement and were not living together at the end of the year.',
  );
};

/** EIC: you were a U.S. citizen or resident alien all year. */
export const earnedIncomeCitizenship: Condition = (a) =>
  a.is('tpCitizenship', Citizenship.nonresidentAlien)
    ? fail('To claim EIC you must be a U.S. citizen or resident alien all year.')
    : PASS;

/**
 * EIC: you aren't someone else's qualifying child. Support doesn't count for EIC (Pub 596, rule 10), so this is
 * asked even when no one can claim you as a dependent. A couple claiming EIC on a joint return never is one.
 */
export const notQualifyingChildOfAnother: Condition = (a) => {
  if (filesJointly(a)) return PASS;
  return a.yes('tpIsQualifyingChildOfAnother') ? fail('You are someone else\'s qualifying child for EIC.') : PASS;
};

/** Education credits: neither you nor your spouse (on a joint return) is a nonresident alien. */
export const notNonresidentForEducation: Condition = (a) => {
  const nonresident = a.is('tpCitizenship', Citizenship.nonresidentAlien) ||
    (filesJointly(a) && a.is('spouseCitizenship', Citizenship.nonresidentAlien));
  return nonresident ? fail('Education credits are not allowed if you or your spouse is treated as a nonresident alien.') : PASS;
};
