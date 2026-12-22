/** The answer values for the questions that have more than Yes and No. */

export const YES = 'yes';
export const NO = 'no';

export const Citizenship = {
  usCitizen: 'usCitizen',
  residentAlien: 'residentAlien',
  nonresidentAlien: 'nonresidentAlien',
} as const;

export const DependentCitizenship = {
  usCitizen: 'usCitizen',
  residentAlien: 'residentAlien',
  canadaMexico: 'canadaMexico',
  none: 'none',
} as const;

export const AgeBand = {
  bornThisYear: 'bornThisYear',
  from1to12: 'from1to12',
  thirteen: 'thirteen',
  from14to16: 'from14to16',
  seventeen: 'seventeen',
  eighteen: 'eighteen',
  from19to23: 'from19to23',
  over23: 'over23',
} as const;

export const MonthsTogether = {
  none: 'none',
  from1to6: 'from1to6',
  from7to11: 'from7to11',
  twelve: 'twelve',
} as const;

export const LivedLonger = {
  withYou: 'withYou',
  withOtherParent: 'withOtherParent',
  same: 'same',
} as const;

export const Relationship = {
  child: 'child',
  stepchild: 'stepchild',
  fosterChild: 'fosterChild',
  grandchild: 'grandchild',
  sibling: 'sibling',
  nieceNephew: 'nieceNephew',
  siblingDescendant: 'siblingDescendant',
  stepsibling: 'stepsibling',
  stepsiblingDescendant: 'stepsiblingDescendant',
  parent: 'parent',
  ancestor: 'ancestor',
  auntUncle: 'auntUncle',
  stepparent: 'stepparent',
  inLaw: 'inLaw',
  spouse: 'spouse',
  other: 'other',
} as const;
