import { isUnder13, isUnder17 } from '../model/ages';
import { AgeBand, DependentCitizenship } from '../model/choices';
import { dependentMarried, monthsWithYou, youAreParent } from '../model/inferredAnswers';
import { livedOverHalfYear } from '../model/residency';
import { allPass, fail, maybe, PASS, requireNo, requireYes, type Condition } from './check';
import { filesJointly } from './filingConditions';

/** Conditions about the dependent and ID numbers. Each follows the Condition contract (check.ts). */

/** You have an SSN valid for employment. */
export const yourSsn = requireYes('tpHasSsn', 'You do not have an SSN valid for employment.');

/** On a joint return, your spouse has an SSN valid for employment. */
export const spouseSsnIfJoint: Condition = (a) => {
  if (!filesJointly(a)) return PASS;
  return a.yes('spouseHasSsn') ? PASS : fail('Your spouse does not have an SSN valid for employment.');
};

/** You, or your spouse on a joint return, have an SSN valid for employment. */
export const yourOrSpouseSsn: Condition = (a) => {
  if (a.yes('tpHasSsn')) return PASS;
  if (filesJointly(a) && a.yes('spouseHasSsn')) return PASS;
  return fail(filesJointly(a)
    ? 'Neither you nor your spouse has an SSN valid for employment.'
    : 'You do not have an SSN valid for employment.');
};

/** The dependent has an SSN valid for employment. */
export const dependentSsn = requireYes('depHasSsn', '{Dep} does not have an SSN valid for employment.');

/** The dependent was not married (worked out as not married at 13 or younger). */
export const dependentNotMarried: Condition = (a) => (dependentMarried(a) ? fail('{Dep} was married.') : PASS);

/** The dependent is a U.S. citizen, national or resident, not a resident of Canada or Mexico. */
export const dependentUsPerson: Condition = (a) =>
  a.is('depCitizenship', DependentCitizenship.canadaMexico)
    ? fail('{Dep} must be a U.S. citizen, U.S. national or U.S. resident, not a resident of Canada or Mexico.')
    : PASS;

/** The dependent was under 17 at the end of the year. */
export const under17: Condition = (a) =>
  isUnder17(a.value('depAge')) ? PASS : fail('{Dep} was 17 or older at the end of the year.');

/** Chart 1: care for a child under 13, or anyone not able to care for themselves. */
export const careAgeOrNeedsCare: Condition = (a) => {
  const age = a.value('depAge');
  if (isUnder13(age) || !a.yes('ableToCareForSelf')) return PASS;
  if (age === AgeBand.thirteen) return maybe('Only care before {dep}\'s 13th birthday counts.');
  return fail('The care credit is only for a child under 13 or someone not able to care for themselves.');
};

/** The dependent is not able to care for themselves. */
export const careNeeded = requireNo(
  'ableToCareForSelf', 'The care credit here needs {dep} to be not able to care for themselves.');

/** The dependent lived with you for more than half the year. */
export const livedWithYouOverHalfYear: Condition = (a) =>
  livedOverHalfYear(monthsWithYou(a)) ? PASS : fail('{Dep} did not live with you for more than half the year.');

/** American Opportunity Credit: the dependent has no felony drug conviction. */
export const noDrugConviction = requireNo('drugConviction', '{Dep} had a felony drug conviction.');

/** CTC's own tests, after the U.S. person test. */
const CTC_TESTS: readonly Condition[] = [under17, yourOrSpouseSsn, dependentSsn];

/** All the Child Tax Credit's conditions. */
export const CHILD_TAX_CREDIT: readonly Condition[] = [dependentUsPerson, ...CTC_TESTS];

/** The chart's "ODC if the child is over 16 or does not have a valid SSN": ODC only when CTC fails. */
export const OTHER_DEPENDENTS_FOR_A_CHILD: readonly Condition[] = [
  dependentUsPerson,
  (a) => (allPass(CTC_TESTS, a) ? fail('{Dep} qualifies for the Child Tax Credit instead.') : PASS),
];

/** Box 37: medical expenses only if you are the parent. */
export const medicalIfParent: Condition = (a) =>
  youAreParent(a) ? PASS : fail('Only a parent can deduct {dep}\'s medical expenses in this situation.');

/** Boxes 55 and 58: medical expenses, unless the noncustodial parent claims the child and you are not a parent. */
export const medicalUnlessNoncustodialClaims: Condition = (a) => {
  if (youAreParent(a) || !a.yes('noncustodialParentClaims')) return PASS;
  return fail('{Dep}\'s noncustodial parent is claiming {dep} as a dependent, and you are not a parent.');
};

/** Block A: medical expenses only for a parent, and only under the divorced or separated parents rules. */
export const medicalBlockA: Condition = (a) =>
  youAreParent(a)
    ? maybe('Only if the tests for a child of divorced or separated parents are met.')
    : fail('Generally, {dep} is not your qualifying person for any tax purpose.');
