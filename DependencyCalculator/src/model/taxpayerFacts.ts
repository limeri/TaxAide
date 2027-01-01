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
    summary: 'Taxpayer citizenship',
    prompt: 'Which of these describes {tp} in {year}?',
    options: citizenshipOptions,
    terms: ['usNational', 'residentAlien'],
  },
  tpHasSsn: {
    about: 'taxpayer',
    summary: 'Taxpayer ID',
    prompt: 'Does {tp} have a Social Security number that is valid for employment?',
    options: yesNo('Yes, a valid SSN', 'No, an ITIN or other ID'),
    terms: ['validSsn'],
  },
  tpMarried: {
    about: 'taxpayer',
    summary: 'Taxpayer marital status',
    prompt: 'Was {tp} married on December 31, {year}?',
    details: [
      'Answer No if {tp} was legally separated under a divorce or separate maintenance decree.',
      'Answer Yes if {tp} was married, even if the spouse lives somewhere else.',
    ],
    options: yesNo('Yes, married', 'No, not married'),
  },
  filingJointly: {
    about: 'taxpayer',
    summary: 'Filing jointly',
    prompt: 'Is {tp} filing a joint return with {tps} spouse?',
    options: yesNo(),
  },
  spouseCitizenship: {
    about: 'taxpayer',
    summary: 'Spouse\'s citizenship',
    prompt: 'Which of these describes {tps} spouse in {year}?',
    options: citizenshipOptions,
    terms: ['usNational', 'residentAlien'],
  },
  spouseHasSsn: {
    about: 'taxpayer',
    summary: 'Spouse\'s ID',
    prompt: 'Does {tps} spouse have a Social Security number that is valid for employment?',
    options: yesNo('Yes, a valid SSN', 'No, an ITIN or other ID'),
    terms: ['validSsn'],
  },
  livedApartFromSpouse: {
    about: 'taxpayer',
    summary: 'Lived apart from spouse',
    prompt: 'Did {tp} and {tps} spouse live apart for all of the last six months of {year}?',
    details: ['A spouse who is only temporarily away still counts as living with {tp}.'],
    options: yesNo(),
    terms: ['temporaryAbsence'],
  },
  separationAgreement: {
    about: 'taxpayer',
    summary: 'Separation agreement, and apart at year end',
    prompt: 'Do both of these apply to {tp}?',
    details: [
      '{Tp} has a separation decree, instrument or written agreement with {tps} spouse (not a divorce decree).',
      '{Tp} and {tps} spouse were not living in the same household at the end of {year}.',
    ],
    options: yesNo('Yes, both apply', 'No'),
  },
  spouseNonresidentAlien: {
    about: 'taxpayer',
    summary: 'Spouse a nonresident alien',
    prompt: 'Was {tps} spouse a nonresident alien at any time in {year}?',
    details: ['Answer No if {tp} is choosing to treat the spouse as a resident alien.'],
    options: yesNo(),
    terms: ['residentAlien'],
  },
  spouseDiedRecently: {
    about: 'taxpayer',
    summary: 'Spouse died in the last two years',
    prompt: 'Do both of these apply to {tp}?',
    details: [
      '{Tps} spouse died in {deathYears}, and {tp} did not remarry before the end of {year}.',
      '{Tp} could have filed a joint return with the spouse for the year the spouse died.',
    ],
    options: yesNo('Yes, both apply', 'No'),
  },
  tpCanBeClaimed: {
    about: 'taxpayer',
    summary: 'Someone can claim taxpayer',
    prompt: 'Can anyone else claim {tpOrSpouse} as a dependent?',
    details: [
      'Someone else can claim {tpOrSpouse} as their qualifying child or as their qualifying relative.',
      'As a qualifying child: for example, a son or daughter under 19, or under 24 and a full-time student, ' +
        'who lived with a parent for more than half the year and did not provide more than half of their own support.',
      'As a qualifying relative: for example, a parent or other relative, or someone who lived in the other ' +
        'person\'s home all year, who had gross income under {threshold} and got more than half of their support from that person.',
      'Answer No if the only person who could claim {tpOrSpouse} does not have to file a return, or files only ' +
        'to get back withheld income tax or estimated tax.',
    ],
    options: yesNo(),
    terms: ['qualifyingChild', 'qualifyingRelative', 'anyOtherTaxpayer'],
  },
  tpIsQualifyingChildOfAnother: {
    about: 'taxpayer',
    summary: 'Taxpayer is someone\'s qualifying child for EIC',
    prompt: 'For EIC, is {tp} the qualifying child of someone else, such as a parent {tp} lives with?',
    details: [
      'Answer No if {tp} was 24 or older, unless {tp} was permanently and totally disabled.',
      'Answer Yes if {tp} lived for more than half of {year} with a parent, stepparent, foster parent, grandparent, ' +
        'or older brother, sister, aunt or uncle, and was under 19, or under 24 and a full-time student, or ' +
        'permanently and totally disabled.',
      'For EIC, it does not matter who provided {tps} support.',
      'Answer No if {tp} was married at the end of {year}, unless that person can claim {tp} as a dependent.',
      'Answer No if that person does not have to file a return, and does not file or files only to get back withheld ' +
        'income tax or estimated tax.',
    ],
    options: yesNo(),
    terms: ['fullTimeStudent', 'disabled', 'temporaryAbsence', 'anyOtherTaxpayer'],
  },
  paidOverHalfHomeCost: {
    about: 'taxpayer',
    summary: 'Paid over half the home costs',
    prompt: 'Did {tp} pay more than half the cost of keeping up {tps} home in {year}?',
    options: yesNo(),
    terms: ['keepingUpHome'],
  },
} as const satisfies Record<string, FactDefinition>;
