import type { BoxId } from '../chart/box';
import { SPOUSE_RESULT } from '../chart/chart';
import type { BenefitId } from './benefit';
import { never, type Condition } from './check';
import {
  careAgeOrIncapable, CHILD_TAX_CREDIT, dependentNotMarried, dependentSsn, dependentUsPerson, incapableOfSelfCare,
  livedWithYouOverHalfYear, medicalBlockA, medicalIfParent, medicalUnlessNoncustodialClaims, noDrugConviction,
  OTHER_DEPENDENTS_FOR_A_CHILD, spouseSsnIfJoint, yourOrSpouseSsn, yourSsn,
} from './dependentConditions';
import {
  careCreditFiling, earnedIncomeCitizenship, earnedIncomeFiling, headOfHouseholdMarriage, headOfHouseholdMarriageBox12,
  notMarriedFilingSeparately, notNonresidentForEducation, notQualifyingChildOfAnother, paidHomeCost, survivingSpouse,
} from './filingConditions';

/**
 * What each shaded result box says, turned into the 11 benefits.
 * A benefit missing from a box's rules is NO; one with conditions is YES only when they all pass.
 */
export interface ResultTable {
  readonly headline: string;
  readonly rules: Partial<Record<BenefitId, readonly Condition[]>>;
}

const ALWAYS: readonly Condition[] = [];
const HOH = [headOfHouseholdMarriage, paidHomeCost];
const QSS = [survivingSpouse, paidHomeCost];
const EIC = [yourSsn, spouseSsnIfJoint, dependentSsn, notQualifyingChildOfAnother, earnedIncomeFiling, earnedIncomeCitizenship];
const EIC_UNMARRIED_CHILD = [dependentNotMarried, ...EIC];
const EDUCATION = [notMarriedFilingSeparately, notNonresidentForEducation, yourOrSpouseSsn, dependentSsn];
const AOC = [...EDUCATION, noDrugConviction];
const CARE_FOR_CHILD = [careAgeOrIncapable, careCreditFiling];
const CARE_IF_INCAPABLE = [incapableOfSelfCare, careCreditFiling];
const CARE_FOR_RELATIVE = [livedWithYouOverHalfYear, incapableOfSelfCare, careCreditFiling];
const ODC_FOR_RELATIVE = [dependentUsPerson];

const NEITHER = '{Dep} is not your qualifying child or qualifying relative for any tax purpose.';
const CHILD_AND_DEPENDENT = '{Dep} is your qualifying child and your dependent.';
const CHILD_NOT_DEPENDENT = '{Dep} is your qualifying child, but not your dependent.';
const RELATIVE_AND_DEPENDENT = '{Dep} is your qualifying relative and your dependent.';

const CHART_1_RESULTS: Record<BoxId, ResultTable> = {
  '1.9': { headline: NEITHER, rules: {} },
  '1.12': {
    headline: '{Dep} is your qualifying child for head of household only.',
    rules: { headOfHousehold: [headOfHouseholdMarriageBox12, paidHomeCost] },
  },
  '1.35': {
    headline: CHILD_AND_DEPENDENT,
    rules: {
      dependentChild: ALWAYS, headOfHousehold: HOH, survivingSpouse: QSS, childCare: CARE_FOR_CHILD, medical: ALWAYS,
      childTaxCredit: CHILD_TAX_CREDIT, otherDependents: OTHER_DEPENDENTS_FOR_A_CHILD, earnedIncome: EIC,
      lifetimeLearning: EDUCATION, americanOpportunity: AOC,
    },
  },
  '1.36': { headline: CHILD_NOT_DEPENDENT, rules: { earnedIncome: EIC_UNMARRIED_CHILD } },
  '1.37': {
    headline: CHILD_NOT_DEPENDENT,
    rules: { headOfHousehold: HOH, earnedIncome: EIC, childCare: CARE_FOR_CHILD, medical: [medicalIfParent] },
  },
  '1.38': {
    headline: 'Generally, {dep} is not your qualifying child or qualifying relative for any tax purpose.',
    rules: {
      earnedIncome: [never(
        '{Dep} is not your qualifying child for EIC. You may still claim EIC without a qualifying child ' +
          'if no one can claim you as a dependent and you meet the EIC rules.')],
      medical: [medicalBlockA],
    },
  },
  '1.49': { headline: CHILD_NOT_DEPENDENT, rules: { medical: ALWAYS } },
  '1.52': {
    headline: CHILD_AND_DEPENDENT,
    rules: {
      dependentChild: ALWAYS, childTaxCredit: CHILD_TAX_CREDIT, otherDependents: OTHER_DEPENDENTS_FOR_A_CHILD,
      lifetimeLearning: EDUCATION, americanOpportunity: AOC, medical: ALWAYS,
    },
  },
  '1.53': { headline: CHILD_NOT_DEPENDENT, rules: { medical: ALWAYS } },
  '1.55': {
    headline: CHILD_NOT_DEPENDENT,
    rules: {
      headOfHousehold: HOH, survivingSpouse: QSS, childCare: CARE_IF_INCAPABLE, earnedIncome: EIC_UNMARRIED_CHILD,
      medical: [medicalUnlessNoncustodialClaims],
    },
  },
  '1.56': { headline: CHILD_NOT_DEPENDENT, rules: { earnedIncome: EIC_UNMARRIED_CHILD } },
  '1.58': {
    headline: CHILD_NOT_DEPENDENT,
    rules: { childCare: CARE_IF_INCAPABLE, medical: [medicalUnlessNoncustodialClaims], survivingSpouse: QSS },
  },
  '1.59': { headline: NEITHER, rules: {} },
};

const CHART_2_RESULTS: Record<BoxId, ResultTable> = {
  '2.2': { headline: NEITHER, rules: {} },
  '2.9': { headline: NEITHER, rules: {} },
  '2.12': {
    headline: '{Dep} is your qualifying person, but not your dependent.',
    rules: { survivingSpouse: QSS, childCare: CARE_FOR_RELATIVE, medical: ALWAYS },
  },
  '2.24': {
    headline: RELATIVE_AND_DEPENDENT,
    rules: {
      dependentRelative: ALWAYS, otherDependents: ODC_FOR_RELATIVE, childCare: CARE_FOR_RELATIVE,
      lifetimeLearning: EDUCATION, americanOpportunity: AOC, medical: ALWAYS,
    },
  },
  '2.25': {
    headline: RELATIVE_AND_DEPENDENT,
    rules: {
      dependentRelative: ALWAYS, headOfHousehold: HOH, survivingSpouse: QSS, otherDependents: ODC_FOR_RELATIVE,
      childCare: CARE_FOR_RELATIVE, lifetimeLearning: EDUCATION, americanOpportunity: AOC, medical: ALWAYS,
    },
  },
};

const SPOUSE: Record<BoxId, ResultTable> = {
  [SPOUSE_RESULT]: {
    headline: 'Your spouse is never your dependent. A spouse who could not care for themselves can still count for the care credit.',
    rules: { childCare: CARE_IF_INCAPABLE },
  },
};

export const RESULT_TABLES: Readonly<Record<BoxId, ResultTable>> = { ...CHART_1_RESULTS, ...CHART_2_RESULTS, ...SPOUSE };
