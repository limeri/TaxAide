import { yesNo, type FactDefinition } from './factDefinition';

/** Questions about the dependent that settle the conditions on the chart's final box. */
export const FOLLOW_UP_FACTS = {
  depHasSsn: {
    about: 'dependent',
    summary: 'Dependent ID',
    prompt: 'Does {dep} have a Social Security number that is valid for employment?',
    options: yesNo('Yes, a valid SSN', 'No, an ITIN or other ID'),
    terms: ['validSsn'],
  },

  ableToCareForSelf: {
    about: 'dependent',
    summary: 'Able to care for themselves',
    prompt: 'Is {dep} able to care for themselves, both mentally and physically?',
    options: yesNo('Yes, able', 'No, not able'),
    terms: ['selfCare'],
  },
  drugConviction: {
    about: 'dependent',
    summary: 'Felony drug conviction',
    prompt: 'Did {dep} have a felony drug conviction by the end of {year}?',
    details: ['This only affects the American Opportunity Credit.'],
    options: yesNo(),
  },

  youAreParent: {
    about: 'dependent',
    summary: 'Taxpayer is a parent',
    prompt: 'Is {tpOrSpouse} {dep}\'s parent?',
    options: yesNo(),
  },
  noncustodialParentClaims: {
    about: 'dependent',
    summary: 'Noncustodial parent claims the dependent',
    prompt: 'Is {dep}\'s noncustodial parent claiming {dep} as a dependent?',
    options: yesNo(),
    terms: ['custodialParent', 'form8332'],
  },
} as const satisfies Record<string, FactDefinition>;
