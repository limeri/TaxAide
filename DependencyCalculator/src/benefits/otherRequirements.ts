import type { BenefitId } from './benefit';

/**
 * Requirements the charts don't cover, condensed from "Other Requirements Not Covered by Charts" (pages 5-6).
 * They are shown with each benefit so the volunteer can check them.
 */

const FORM_8862 = 'If the IRS disallowed this credit in an earlier year, you may need to file Form 8862 before claiming it again.';

const EDUCATION = [
  'The payments must be to a qualifying school and for qualifying expenses.',
  'Payments made from certain tax-free funds cannot be counted.',
  'Neither you nor your spouse can be treated as a nonresident alien.',
  'Only one education credit can be claimed per student.',
];

export const OTHER_REQUIREMENTS: Record<BenefitId, readonly string[]> = {
  dependentChild: [],
  dependentRelative: [],
  headOfHousehold: [
    'You must pay more than half the cost of keeping up the home for the time you and the qualifying person live there.',
    'A nonresident alien spouse is never a qualifying person for head of household.',
  ],
  survivingSpouse: [
    'Your spouse must have died in {deathYears}. See Publication 3 if your spouse was missing in action.',
    'You must have been able to file a joint return with your spouse for the year they died.',
    'You must not have remarried.',
  ],
  childCare: [
    'You (and your spouse, if filing jointly) must have earned income. Special rules apply to full-time students and people unable to care for themselves.',
    'You must pay for the care so you can work or look for work.',
    'The care must be for the person\'s well-being and protection, not education (below kindergarten and day camp are fine).',
    'You cannot pay your spouse, the child\'s other parent, your dependent, or your own child under 19.',
    'You must make a reasonable effort to get the provider\'s name, address and SSN or EIN.',
  ],
  medical: [
    'You must have paid the expenses, and not used them for another deduction or credit.',
    'You can include expenses paid this year for someone who was your qualifying person when the expenses were incurred.',
  ],
  childTaxCredit: [FORM_8862],
  otherDependents: [FORM_8862],
  earnedIncome: [
    'You must have earned income (not counting income earned while in prison).',
    'Your investment income cannot be over the limit in NTTC 4012, Tab I.',
    'You must be a U.S. citizen or resident alien all year.',
    'You must live with the child in the U.S. (the 50 states and D.C.) for more than half the year.',
    'You cannot claim the foreign earned income exclusion.',
    FORM_8862,
  ],
  lifetimeLearning: EDUCATION,
  americanOpportunity: [
    ...EDUCATION,
    'Only for the first four years of college (as the school counts them), for at most four tax years, ' +
      'studying at least half-time toward a degree or certificate.',
    FORM_8862,
  ],
};
