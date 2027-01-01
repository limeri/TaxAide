import { AgeBand as A, Citizenship, DependentCitizenship as C, MonthsTogether as M, Relationship as R } from '../model/choices';
import { yesNo, type AnswerOption, type FactDefinition } from '../model/factDefinition';

/**
 * The questions about a household of a grandparent, a parent and a child. Each is asked once, and answers the
 * matching chart questions for every adult. "taxpayer" facts are kept when another child is checked.
 */

/** The answers that name a person, a support provider, or where the other parent fits in. */
export const Who = {
  parent: 'parent',
  grandparent: 'grandparent',
  other: 'other',
  self: 'self',
  parents: 'parents',
  neither: 'neither',
  same: 'same',
  spouse: 'spouse',
  none: 'none',
} as const;

const citizenshipOptions: readonly AnswerOption[] = [
  { value: Citizenship.usCitizen, label: 'U.S. citizen or U.S. national' },
  { value: Citizenship.residentAlien, label: 'Resident alien' },
  { value: Citizenship.nonresidentAlien, label: 'Nonresident alien' },
];

const monthOptions: readonly AnswerOption[] = [
  { value: M.none, label: '0 months' },
  { value: M.from1to6, label: '1 to 6 months' },
  { value: M.from7to11, label: '7 to 11 months' },
  { value: M.twelve, label: '12 months' },
];

const MONTHS_NOTE = 'Count temporary absences, such as school, illness, business, vacation or military service, as time living there.';
const SSN = yesNo('Yes, a valid SSN', 'No, an ITIN or other ID');

/** The questions asked about each of the two adults; {a} stands for the adult. */
const ADULT_FACTS = {
  Married: {
    about: 'taxpayer',
    summary: '{A} married',
    prompt: 'Was {a} married on December 31, {year}?',
    details: [
      'Answer No if {a} was legally separated under a divorce or separate maintenance decree.',
      'Answer Yes if {a} was married, even if the spouse lives somewhere else.',
    ],
    options: yesNo('Yes, married', 'No, not married'),
  },
  FilesJointly: {
    about: 'taxpayer',
    summary: '{A} filing jointly',
    prompt: 'Is {a} filing a joint return with a spouse?',
    options: yesNo(),
  },
  SpouseApart: {
    about: 'taxpayer',
    summary: '{A} lived apart from spouse',
    prompt: 'Did {a} and {a}\'s spouse live apart for all of the last six months of {year}?',
    details: ['A spouse who is only temporarily away still counts as living with {a}.'],
    options: yesNo(),
    terms: ['temporaryAbsence'],
  },
  SeparationAgreement: {
    about: 'taxpayer',
    summary: '{A}: separation agreement, and apart at year end',
    prompt: 'Do both of these apply to {a}?',
    details: [
      '{A} has a separation decree, instrument or written agreement with the spouse (not a divorce decree).',
      '{A} and the spouse were not living in the same household at the end of {year}.',
    ],
    options: yesNo('Yes, both apply', 'No'),
  },
  SpouseNonresident: {
    about: 'taxpayer',
    summary: '{A}\'s spouse a nonresident alien',
    prompt: 'Was {a}\'s spouse a nonresident alien at any time in {year}?',
    details: ['Answer No if {a} is choosing to treat the spouse as a resident alien.'],
    options: yesNo(),
    terms: ['residentAlien'],
  },
  SpouseDied: {
    about: 'taxpayer',
    summary: '{A}\'s spouse died in the last two years',
    prompt: 'Did {a}\'s spouse die in {deathYears}, with no remarriage since?',
    details: ['Answer No if {a} could not have filed a joint return with the spouse for the year the spouse died.'],
    options: yesNo(),
  },
  MustFile: {
    about: 'taxpayer',
    summary: '{A} has to file',
    prompt: 'Does {a} have to file a tax return for {year}?',
    details: ['Answer No if {a} does not have to file, and would file only to get back withheld income tax or estimated tax.'],
    options: yesNo(),
    terms: ['anyOtherTaxpayer'],
  },
  Citizenship: {
    about: 'taxpayer',
    summary: '{A} citizenship',
    prompt: 'Which of these describes {a} in {year}?',
    options: citizenshipOptions,
    terms: ['usNational', 'residentAlien'],
  },
  HasSsn: {
    about: 'taxpayer',
    summary: '{A} ID',
    prompt: 'Does {a} have a Social Security number that is valid for employment?',
    options: SSN,
    terms: ['validSsn'],
  },
  SpouseCitizenship: {
    about: 'taxpayer',
    summary: '{A}\'s spouse\'s citizenship',
    prompt: 'Which of these describes {a}\'s spouse in {year}?',
    options: citizenshipOptions,
    terms: ['usNational', 'residentAlien'],
  },
  SpouseHasSsn: {
    about: 'taxpayer',
    summary: '{A}\'s spouse\'s ID',
    prompt: 'Does {a}\'s spouse have a Social Security number that is valid for employment?',
    options: SSN,
    terms: ['validSsn'],
  },
} as const satisfies Record<string, FactDefinition>;

/** One of the two adults the calculator works out benefits for. */
export type Adult = 'parent' | 'grandparent';
type AdultFactId<A extends Adult> = `${A}${keyof typeof ADULT_FACTS}`;

/**
 * Writes the adult questions for one adult, by putting that adult's placeholder in place of {a}.
 * @param adult - Which adult.
 * @returns The questions, by id, such as parentMarried.
 */
function factsAbout<A extends Adult>(adult: A): Record<AdultFactId<A>, FactDefinition> {
  const capital = adult.charAt(0).toUpperCase() + adult.slice(1);
  const name = (text: string) => text.replaceAll('{a}', `{${adult}}`).replaceAll('{A}', `{${capital}}`);
  const entries = Object.entries<FactDefinition>(ADULT_FACTS).map(([id, fact]) => [`${adult}${id}`, {
    ...fact, summary: name(fact.summary), prompt: name(fact.prompt), details: fact.details?.map(name),
  }]);
  return Object.fromEntries(entries) as Record<AdultFactId<A>, FactDefinition>;
}

const SHARED_FACTS = {
  allCitizensWithSsn: {
    about: 'taxpayer',
    summary: 'All U.S. citizens with valid SSNs',
    prompt: 'Is everyone in the household a U.S. citizen with a Social Security number that is valid for employment?',
    details: ['Include the spouse of anyone filing a joint return. If No, the next questions ask about each person.'],
    options: yesNo(),
    terms: ['usNational', 'validSsn'],
  },
  homeCostPayer: {
    about: 'taxpayer',
    summary: 'Paid over half the home costs',
    prompt: 'Who paid more than half the cost of keeping up the home in {year}?',
    options: [
      { value: Who.parent, label: '{Parent}' },
      { value: Who.grandparent, label: '{Grandparent}' },
      { value: Who.neither, label: 'Neither paid more than half' },
    ],
    terms: ['keepingUpHome'],
  },
  grandparentCanBeClaimed: {
    about: 'taxpayer',
    summary: 'Someone can claim {grandparent}',
    prompt: 'Can anyone claim {grandparent} (or {grandparent}\'s spouse, on a joint return) as a dependent?',
    details: ['For example, a son or daughter who provides more than half of {grandparent}\'s support.'],
    options: yesNo(),
    terms: ['qualifyingRelative', 'anyOtherTaxpayer'],
  },
} as const satisfies Record<string, FactDefinition>;

/** The questions about the parent as someone the grandparent might claim. */
const PARENT_FACTS = {
  parentRelationship: {
    about: 'taxpayer',
    summary: '{Parent} is {grandparent}\'s',
    prompt: 'How is {parent} related to {grandparent}?',
    options: [
      { value: R.child, label: 'Son, daughter or adopted child' },
      { value: R.stepchild, label: 'Stepchild' },
      { value: R.inLaw, label: 'Son-in-law or daughter-in-law' },
    ],
  },
  parentAge: {
    about: 'taxpayer',
    summary: '{Parent} age on 12/31',
    prompt: 'How old was {parent} on December 31, {year}?',
    options: [
      { value: A.from14to16, label: '16 or younger' },
      { value: A.seventeen, label: '17' },
      { value: A.eighteen, label: '18' },
      { value: A.from19to23, label: '19 to 23' },
      { value: A.over23, label: '24 or older' },
    ],
  },
  parentStudent: {
    about: 'taxpayer',
    summary: '{Parent} full-time student',
    prompt: 'Was {parent} a full-time student for some part of at least five months of {year}?',
    options: yesNo(),
    terms: ['fullTimeStudent', 'school'],
  },
  parentDisabled: {
    about: 'taxpayer',
    summary: '{Parent} permanently and totally disabled',
    prompt: 'Was {parent} permanently and totally disabled?',
    options: yesNo(),
    terms: ['disabled'],
  },
  parentMonthsWithGrandparent: {
    about: 'taxpayer',
    summary: 'Months {parent} lived with {grandparent}',
    prompt: 'How many months of {year} did {parent} live with {grandparent}?',
    details: [MONTHS_NOTE],
    options: monthOptions,
    terms: ['temporaryAbsence'],
  },
  parentSupporter: {
    about: 'taxpayer',
    summary: 'Gave over half of {parent}\'s support',
    prompt: 'Who provided more than half of {parent}\'s own support?',
    details: ['This is about {parent} only, not {child}.'],
    options: [
      { value: Who.self, label: '{Parent}' },
      { value: Who.grandparent, label: '{Grandparent}' },
      { value: Who.neither, label: 'Someone else, or no one person' },
    ],
    terms: ['support'],
  },
  parentSupportAgreement: {
    about: 'taxpayer',
    summary: 'Multiple support agreement for {parent}',
    prompt: 'Did {grandparent} provide more than 10% of {parent}\'s support, and have a multiple support agreement for {parent}?',
    options: yesNo(),
    terms: ['support'],
  },
  parentIncomeUnderLimit: {
    about: 'taxpayer',
    summary: '{Parent} income under the limit',
    prompt: 'Was {parent}\'s gross income less than {threshold}?',
    details: ['Do not count tax-exempt income, such as nontaxable Social Security.'],
    options: yesNo(),
    terms: ['grossIncome', 'threshold'],
  },
  parentIncomeWithoutWorkshop: {
    about: 'taxpayer',
    summary: '{Parent} income under the limit, not counting sheltered workshop pay',
    prompt: 'Not counting income from a sheltered workshop, was {parent}\'s gross income less than {threshold}?',
    options: yesNo(),
    terms: ['grossIncome', 'threshold'],
  },
  parentAbleToCare: {
    about: 'taxpayer',
    summary: '{Parent} able to care for themselves',
    prompt: 'Is {parent} able to care for themselves, both mentally and physically?',
    options: yesNo('Yes, able', 'No, not able'),
    terms: ['selfCare'],
  },
  parentDrugConviction: {
    about: 'taxpayer',
    summary: '{Parent} felony drug conviction',
    prompt: 'Did {parent} have a felony drug conviction by the end of {year}?',
    details: ['This only affects the American Opportunity Credit.'],
    options: yesNo(),
  },
} as const satisfies Record<string, FactDefinition>;

const CHILD_FACTS = {
  childAge: {
    about: 'dependent',
    summary: '{Child} age on 12/31',
    prompt: 'How old was {child} on December 31, {year}?',
    options: [
      { value: A.bornThisYear, label: 'Born in {year}' },
      { value: A.from1to12, label: '1 to 12' },
      { value: A.thirteen, label: '13' },
      { value: A.from14to16, label: '14 to 16' },
      { value: A.seventeen, label: '17' },
      { value: A.eighteen, label: '18' },
      { value: A.from19to23, label: '19 to 23' },
      { value: A.over23, label: '24 or older' },
    ],
    birthDateHelper: true,
  },
  childStudent: {
    about: 'dependent',
    summary: '{Child} full-time student',
    prompt: 'Was {child} a full-time student for some part of at least five months of {year}?',
    options: yesNo(),
    terms: ['fullTimeStudent', 'school'],
  },
  childDisabled: {
    about: 'dependent',
    summary: '{Child} permanently and totally disabled',
    prompt: 'Was {child} permanently and totally disabled?',
    options: yesNo(),
    terms: ['disabled'],
  },
  childMonthsWithParent: {
    about: 'dependent',
    summary: 'Months {child} lived with {parent}',
    prompt: 'How many months of {year} did {child} live with {parent}, in any home?',
    details: [MONTHS_NOTE, 'If {child} was born or died during the year and lived with {parent} the whole time they were alive, choose 12 months.'],
    options: monthOptions,
    terms: ['temporaryAbsence', 'birthDeath', 'missingChild'],
  },
  childMonthsWithGrandparent: {
    about: 'dependent',
    summary: 'Months {child} lived with {grandparent}',
    prompt: 'How many months of {year} did {child} live with {grandparent}?',
    details: [MONTHS_NOTE, 'If {child} was born or died during the year and lived with {grandparent} the whole time they were alive, choose 12 months.'],
    options: monthOptions,
    terms: ['temporaryAbsence', 'birthDeath'],
  },
  childMarried: {
    about: 'dependent',
    summary: '{Child} married',
    prompt: 'Was {child} married at the end of {year}?',
    options: yesNo('Yes, married', 'No, not married'),
  },
  childFilesJointly: {
    about: 'dependent',
    summary: '{Child} files a joint return',
    prompt: 'Is {child} filing a joint return with a spouse?',
    details: ['Answer No if they are filing only to get back withheld income tax or estimated tax.'],
    options: yesNo(),
  },
  childCitizenship: {
    about: 'dependent',
    summary: '{Child} citizenship',
    prompt: 'During {year}, was {child} any of these?',
    options: [
      { value: C.usCitizen, label: 'U.S. citizen or U.S. national' },
      { value: C.residentAlien, label: 'U.S. resident alien' },
      { value: C.canadaMexico, label: 'A resident of Canada or Mexico' },
      { value: C.none, label: 'None of these' },
    ],
    terms: ['usNational', 'residentAlien'],
  },
  childHasSsn: {
    about: 'dependent',
    summary: '{Child} ID',
    prompt: 'Does {child} have a Social Security number that is valid for employment?',
    options: SSN,
    terms: ['validSsn'],
  },
  childSupporter: {
    about: 'dependent',
    summary: 'Gave over half of {child}\'s support',
    prompt: 'Who provided more than half of {child}\'s support?',
    details: ['This is about {child} only, not {parent}.'],
    options: [
      { value: Who.parents, label: 'One or both parents, or their new spouses' },
      { value: Who.grandparent, label: '{Grandparent}' },
      { value: Who.self, label: '{Child}' },
      { value: Who.neither, label: 'Someone else, or none of these alone' },
    ],
    terms: ['support'],
  },
  parentSupportedMost: {
    about: 'dependent',
    summary: 'Parent who gave over half of {child}\'s support',
    prompt: 'Did one parent alone provide more than half of {child}\'s support?',
    options: [
      { value: Who.parent, label: 'Yes, {parent}' },
      { value: Who.other, label: 'Yes, the other parent' },
      { value: Who.neither, label: 'No, only both together' },
    ],
    terms: ['support'],
  },
  childSupportAgreement: {
    about: 'dependent',
    summary: 'Multiple support agreement for {child}',
    prompt: 'Is there a multiple support agreement that lets one of these people claim {child}?',
    details: ['That person must have provided more than 10% of {child}\'s support.'],
    options: [
      { value: Who.parent, label: 'Yes, {parent}' },
      { value: Who.grandparent, label: 'Yes, {grandparent}' },
      { value: Who.none, label: 'No' },
    ],
    terms: ['support'],
  },
  childIncomeUnderLimit: {
    about: 'dependent',
    summary: '{Child} income under the limit',
    prompt: 'Was {child}\'s gross income less than {threshold}?',
    details: ['Do not count tax-exempt income, such as nontaxable Social Security.'],
    options: yesNo(),
    terms: ['grossIncome', 'threshold'],
  },
  childIncomeWithoutWorkshop: {
    about: 'dependent',
    summary: '{Child} income under the limit, not counting sheltered workshop pay',
    prompt: 'Not counting income from a sheltered workshop, was {child}\'s gross income less than {threshold}?',
    options: yesNo(),
    terms: ['grossIncome', 'threshold'],
  },
  childAbleToCare: {
    about: 'dependent',
    summary: '{Child} able to care for themselves',
    prompt: 'Is {child} able to care for themselves, both mentally and physically?',
    options: yesNo('Yes, able', 'No, not able'),
    terms: ['selfCare'],
  },
  childDrugConviction: {
    about: 'dependent',
    summary: '{Child} felony drug conviction',
    prompt: 'Did {child} have a felony drug conviction by the end of {year}?',
    details: ['This only affects the American Opportunity Credit.'],
    options: yesNo(),
  },
} as const satisfies Record<string, FactDefinition>;

/** The questions about the child's other parent, and how the adults compare. */
const OTHER_PARENT_FACTS = {
  otherParent: {
    about: 'dependent',
    summary: '{Child}\'s other parent',
    prompt: 'Who is {child}\'s other parent?',
    options: [
      { value: Who.spouse, label: '{Parent}\'s spouse' },
      { value: Who.other, label: 'Someone else' },
      { value: Who.none, label: 'No one who could claim {child} (for example, died before {year} or is not known)' },
    ],
  },
  childMonthsWithOther: {
    about: 'dependent',
    summary: 'Months {child} lived with the other parent',
    prompt: 'How many months of {year} did {child} live with the other parent?',
    details: [MONTHS_NOTE, 'Count months when both parents lived with {child}, too.'],
    options: monthOptions,
    terms: ['temporaryAbsence'],
  },
  otherParentMustFile: {
    about: 'dependent',
    summary: 'Other parent has to file',
    prompt: 'Does {child}\'s other parent have to file a tax return for {year}?',
    details: ['If that is not known, answer Yes.'],
    options: yesNo(),
    terms: ['anyOtherTaxpayer'],
  },
  parentsLivedApart: {
    about: 'dependent',
    summary: 'Parents divorced, separated or apart',
    prompt: 'Were {child}\'s parents divorced or legally separated, or did they live apart for all of the last six months of {year}?',
    options: yesNo(),
  },
  livedLongerWith: {
    about: 'dependent',
    summary: '{Child} lived longer with',
    prompt: 'In {year}, which parent did {child} live with for more nights?',
    options: [
      { value: Who.parent, label: '{Parent}' },
      { value: Who.other, label: 'The other parent' },
      { value: Who.same, label: 'The same number of nights' },
    ],
    terms: ['custodialParent', 'tiebreaker'],
  },
  childInParentsCustody: {
    about: 'dependent',
    summary: '{Child} in parents\' custody over half the year',
    prompt: 'Was {child} in the custody of one or both parents for more than half of {year}?',
    options: yesNo(),
    terms: ['custodialParent'],
  },
  releaseSigned: {
    about: 'dependent',
    summary: 'Form 8332 or decree',
    prompt: 'Does the noncustodial parent have a signed Form 8332, or a decree, that lets them claim {child}?',
    details: [
      'The noncustodial parent is the one {child} lived with for fewer nights.',
      'Form 8332 must be signed by the custodial parent. A similar written statement counts too.',
      'A decree counts only if it is from before 2009 and lets that parent claim {child} with no conditions. ' +
        'If it is from before 1985, see Publication 17.',
    ],
    options: yesNo(),
    terms: ['form8332', 'custodialParent'],
  },
  parentAgiAboveOther: {
    about: 'dependent',
    summary: '{Parent} AGI higher than the other parent\'s',
    prompt: 'Is {parent}\'s AGI higher than the other parent\'s AGI?',
    options: yesNo(),
    terms: ['tiebreaker'],
  },
  grandparentAgiAboveParent: {
    about: 'dependent',
    summary: '{Grandparent} AGI higher than {parent}\'s',
    prompt: 'Is {grandparent}\'s AGI higher than {parent}\'s AGI?',
    details: ['If {child}\'s parents file a joint return together, compare with half of their combined AGI.'],
    options: yesNo(),
    terms: ['tiebreaker'],
  },
  grandparentAgiAboveOther: {
    about: 'dependent',
    summary: '{Grandparent} AGI higher than the other parent\'s',
    prompt: 'Is {grandparent}\'s AGI higher than the AGI of {child}\'s other parent?',
    options: yesNo(),
    terms: ['tiebreaker'],
  },
} as const satisfies Record<string, FactDefinition>;

/** Every household question, by id. */
export const HOUSEHOLD_FACTS = {
  ...SHARED_FACTS, ...factsAbout('parent'), ...factsAbout('grandparent'), ...PARENT_FACTS, ...CHILD_FACTS, ...OTHER_PARENT_FACTS,
};

/** The id of one household question. */
export type HouseholdFactId = keyof typeof HOUSEHOLD_FACTS;

export function householdFact(id: HouseholdFactId): FactDefinition {
  return HOUSEHOLD_FACTS[id];
}
