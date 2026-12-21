import { Citizenship } from './choices';
import { yesNo, type AnswerOption, type FactDefinition } from './factDefinition';

/** The questions about the taxpayer, asked once and kept for the next dependent. */

const citizenshipOptions: readonly AnswerOption[] = [
  { value: Citizenship.usCitizen, label: 'U.S. citizen or U.S. national' },
  { value: Citizenship.residentAlien, label: 'Resident alien' },
  { value: Citizenship.nonresidentAlien, label: 'Nonresident alien' },
];

export const TAXPAYER_FACTS = {
  tpCitizenship: {
    about: 'taxpayer',
    summary: 'Your citizenship',
    prompt: 'Which of these describes you in {year}?',
    options: citizenshipOptions,
    terms: ['usNational', 'residentAlien'],
  },
  tpHasSsn: {
    about: 'taxpayer',
    summary: 'Your ID',
    prompt: 'Do you have a Social Security number that is valid for employment?',
    options: yesNo('Yes, a valid SSN', 'No, an ITIN or other ID'),
    terms: ['validSsn'],
  },
  tpMarried: {
    about: 'taxpayer',
    summary: 'Your marital status',
    prompt: 'Were you married on December 31, {year}?',
    details: [
      'Answer No if you were legally separated under a divorce or separate maintenance decree.',
      'Answer Yes if you were married, even if your spouse lives somewhere else.',
    ],
    options: yesNo('Yes, married', 'No, not married'),
  },
  filingJointly: {
    about: 'taxpayer',
    summary: 'Filing jointly',
    prompt: 'Are you filing a joint return with your spouse?',
    options: yesNo(),
  },
  spouseCitizenship: {
    about: 'taxpayer',
    summary: 'Spouse\'s citizenship',
    prompt: 'Which of these describes your spouse in {year}?',
    options: citizenshipOptions,
    terms: ['usNational', 'residentAlien'],
  },
  spouseHasSsn: {
    about: 'taxpayer',
    summary: 'Spouse\'s ID',
    prompt: 'Does your spouse have a Social Security number that is valid for employment?',
    options: yesNo('Yes, a valid SSN', 'No, an ITIN or other ID'),
    terms: ['validSsn'],
  },
  livedApartFromSpouse: {
    about: 'taxpayer',
    summary: 'Lived apart from spouse',
    prompt: 'Did you and your spouse live apart for all of the last six months of {year}?',
    details: ['A spouse who is only temporarily away still counts as living with you.'],
    options: yesNo(),
    terms: ['temporaryAbsence'],
  },
  spouseNonresidentAlien: {
    about: 'taxpayer',
    summary: 'Spouse a nonresident alien',
    prompt: 'Was your spouse a nonresident alien at any time in {year}?',
    details: ['Answer No if you are choosing to treat your spouse as a resident alien.'],
    options: yesNo(),
    terms: ['residentAlien'],
  },
  spouseDiedRecently: {
    about: 'taxpayer',
    summary: 'Spouse died in the last two years',
    prompt: 'Do both of these apply to you?',
    details: [
      'Your spouse died in {deathYears}, and you did not remarry before the end of {year}.',
      'You could have filed a joint return with your spouse for the year they died.',
    ],
    options: yesNo('Yes, both apply', 'No'),
  },
  tpCanBeClaimed: {
    about: 'taxpayer',
    summary: 'Someone can claim you',
    prompt: 'Can anyone else claim you (or your spouse, if filing jointly) as a dependent?',
    options: yesNo(),
    terms: ['anyOtherTaxpayer'],
  },
  tpIsQualifyingChildOfAnother: {
    about: 'taxpayer',
    summary: 'You are someone\'s qualifying child',
    prompt: 'Are you (or your spouse, if filing jointly) someone else\'s qualifying child?',
    options: yesNo(),
    terms: ['anyOtherTaxpayer'],
  },
  paidOverHalfHomeCost: {
    about: 'taxpayer',
    summary: 'Paid over half the home costs',
    prompt: 'Did you pay more than half the cost of keeping up your home in {year}?',
    options: yesNo(),
    terms: ['keepingUpHome'],
  },
} as const satisfies Record<string, FactDefinition>;
