/**
 * Plain-language definitions of the terms the questions and results use,
 * condensed from the Helpful Definitions on pages 6-8 of the resource tool.
 */

/** One glossary entry: the term and its plain-language definition. */
export interface Definition {
  readonly term: string;
  readonly text: readonly string[];
}

export const GLOSSARY = {
  anyOtherTaxpayer: {
    term: 'Taxpayer ("any other taxpayer")',
    text: [
      'Someone who has to file a tax return.',
      'It does not include a person who files only to get back income tax that was withheld or paid as estimated tax.',
    ],
  },
  birthDeath: {
    term: 'Birth, death, adoption or placement',
    text: [
      'If the person was born, died, was adopted, or was placed with you for adoption or foster care during the year, ' +
        '"more than half the year" means more than half of the part of the year after the birth, adoption or placement, ' +
        'or before the death.',
    ],
  },
  custodialParent: {
    term: 'Custodial and noncustodial parent',
    text: [
      'The custodial parent is the parent the child lived with for the greater number of nights during the year.',
      'The other parent is the noncustodial parent.',
    ],
  },
  fosterChild: {
    term: 'Eligible foster child',
    text: [
      'A child placed with you by an authorized placement agency, or by a judgment, decree or other order of a court.',
    ],
  },
  form8332: {
    term: 'Form 8332',
    text: [
      'The custodial parent uses Form 8332 to release the dependency claim, the child tax credit, ' +
        'and the education and premium tax credits to the noncustodial parent.',
      'The custodial parent keeps head of household, the earned income credit and the child care credit, ' +
        'if the other requirements are met.',
      'The release lasts until the child is emancipated under local law.',
    ],
  },
  fullTimeStudent: {
    term: 'Full-time student',
    text: [
      'Someone enrolled for the number of hours or courses the school calls full-time, ' +
        'for some part of at least five months of the year.',
      'Full-time on-farm training supervised by an accredited school also counts.',
    ],
  },
  grossIncome: {
    term: 'Gross income',
    text: [
      'All income received as money, goods, property or services that is not exempt from tax, ' +
        'including income from outside the U.S. and from selling a main home.',
      'Count only the taxable part of Social Security. Count gains but not losses from Schedule D. ' +
        'For a business or farm, use gross income from Part I, without subtracting losses.',
    ],
  },

  selfCare: {
    term: 'Able to care for themselves',
    text: [
      'Someone is not able to care for themselves if a physical or mental condition keeps them from dressing, ' +
        'cleaning or feeding themselves, or if they need constant attention to avoid injuring themselves or others.',
    ],
  },
  keepingUpHome: {
    term: 'Keeping up a home',
    text: [
      'Costs include rent, mortgage interest, real estate taxes, home insurance, repairs, utilities and food eaten in the home.',
      'Public assistance (such as TANF) you used for these costs counts as money you paid. ' +
        'Money from funds in the child\'s name, such as their Social Security, counts as paid by the child.',
      'For head of household the period can be shorter than a year: it starts when you and a qualifying child live ' +
        'in the same home without your spouse.',
    ],
  },
  missingChild: {
    term: 'Missing child',
    text: [
      'For head of household and qualifying surviving spouse only, a child presumed kidnapped by someone who is not ' +
        'a relative still counts as living in your home until the child is found dead or would have turned 18.',
    ],
  },
  disabled: {
    term: 'Permanently and totally disabled',
    text: [
      'The person cannot do any substantial gainful work because of a physical or mental condition, and',
      'a doctor says the condition has lasted, or is expected to last, at least 12 months in a row, or could lead to death.',
    ],
  },
  qualifyingChild: {
    term: 'Qualifying child',
    text: [
      'Someone who passes all five of these tests for the person claiming them:',
      'Relationship: their child, stepchild, foster child, brother, sister, half-brother, half-sister, stepbrother ' +
        'or stepsister, or a descendant of one of them.',
      'Age: under 19 at the end of the year, or under 24 and a full-time student, and younger than the person ' +
        'claiming them or that person\'s spouse. Someone permanently and totally disabled passes at any age.',
      'Residency: lived with them for more than half the year.',
      'Support: did not provide more than half of their own support.',
      'Joint return: is not filing a joint return, unless only to get back withheld income tax or estimated tax.',
    ],
  },
  qualifyingRelative: {
    term: 'Qualifying relative',
    text: [
      'Someone who is not anyone\'s qualifying child and passes these tests for the person claiming them:',
      'Relationship or household: a close relative, such as a child, brother, sister, parent, grandparent, aunt, ' +
        'uncle, niece, nephew or in-law, or anyone else who lived with them all year as a member of their household.',
      'Gross income: less than {threshold} for the year.',
      'Support: the person claiming them provided more than half of their total support.',
    ],
  },
  relationshipsKept: {
    term: 'Relationships not ended by divorce or death',
    text: [
      'In-laws (mother, father, sister, brother, daughter and son-in-law), stepchildren, stepbrothers, stepsisters, ' +
        'stepmothers and stepfathers stay related to you after a divorce or a death.',
    ],
  },
  residentAlien: {
    term: 'Resident alien',
    text: [
      'Someone with a green card (permanent resident), or who meets the substantial presence test. ' +
        'See NTTC 4012, Tab L.',
    ],
  },
  school: {
    term: 'School',
    text: [
      'An elementary, junior or senior high school, college, university, or technical, trade or vocational school.',
      'On-the-job training, correspondence schools and internet-only schools do not count for the full-time student test.',
    ],
  },
  support: {
    term: 'Support',
    text: [
      'What was spent on the person for food, lodging, clothing, education, medical and dental care, recreation, ' +
        'transportation and similar needs. Compare what each source paid toward the total.',
    ],
  },
  temporaryAbsence: {
    term: 'Temporary absence',
    text: [
      'Time away for illness, school, business, vacation, military service, a stay in a care facility for a ' +
        'permanently and totally disabled child, or jail, when it is reasonable to expect the person to come back ' +
        'and you keep up the home while they are away. It counts as time living with you.',
    ],
  },
  threshold: {
    term: 'Threshold amount',
    text: [
      'The gross income limit for a qualifying relative. It is {threshold} for {year}; ' +
        'see the Tax-Aide intake booklet or NTTC 4012, Tab C, for other years.',
    ],
  },
  tiebreaker: {
    term: 'Tiebreaker rules',
    text: [
      '1. If only one of the people is the child\'s parent, the parent wins (but see rule 5).',
      '2. If the parents file a joint return together, the parents win.',
      '3. If both parents claim the child on separate returns, the parent the child lived with longer wins. ' +
        'If the time was equal, the parent with the higher AGI wins.',
      '4. If no parent can claim the child, the person with the highest AGI wins.',
      '5. If a parent can claim the child but no parent does, the person with the highest AGI wins, but only if their AGI ' +
        'is higher than that of every parent who could claim the child. Parents filing jointly can split their AGI equally.',
      'Within these rules, the people involved can choose which one of them claims the child.',
    ],
  },
  usNational: {
    term: 'U.S. national',
    text: [
      'Someone who is not a U.S. citizen but owes allegiance to the United States, such as American Samoans and ' +
        'Northern Mariana Islanders who chose to be U.S. nationals instead of citizens.',
    ],
  },
  validSsn: {
    term: 'Valid SSN',
    text: [
      'A Social Security number that is valid for employment and was issued by the due date of the return. ' +
        'An ITIN is not an SSN.',
    ],
  },
} as const satisfies Record<string, Definition>;

/** The id of one term in the glossary. */
export type TermId = keyof typeof GLOSSARY;

/**
 * Lists every term in alphabetical order, for the Definitions list.
 * @returns The term ids, sorted by each term's name.
 */
export function allTermIds(): TermId[] {
  return (Object.keys(GLOSSARY) as TermId[]).sort((a, b) =>
    GLOSSARY[a].term.localeCompare(GLOSSARY[b].term),
  );
}
