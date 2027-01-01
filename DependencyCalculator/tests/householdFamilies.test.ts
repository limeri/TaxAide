import { isDependent } from '../src/household/householdResult';
import { choiceOf, family, whoGets, type Household } from './household';

/** The multigeneration test families; see docs/multigeneration-design.md. */

const ALICIA: Household = {
  allCitizensWithSsn: 'yes', parentRelationship: 'child', parentMarried: 'no', parentAge: 'from19to23', parentStudent: 'no',
  parentDisabled: 'no', parentMonthsWithGrandparent: 'from7to11', parentSupporter: 'self', parentMustFile: 'yes',
  childAge: 'from1to12', childMonthsWithParent: 'twelve', childMonthsWithGrandparent: 'from7to11', childSupporter: 'grandparent',
  grandparentMarried: 'no', grandparentMustFile: 'yes', grandparentCanBeClaimed: 'no', grandparentSpouseDied: 'no', homeCostPayer: 'grandparent',
  otherParent: 'other', childMonthsWithOther: 'from1to6', parentsLivedApart: 'yes', grandparentAgiAboveParent: 'yes', otherParentMustFile: 'yes',
};

const OLIVIA: Household = {
  ...ALICIA, parentMarried: 'yes', parentFilesJointly: 'no', parentSpouseApart: 'yes', parentAge: 'over23', otherParent: 'spouse',
  parentMonthsWithGrandparent: 'twelve', childMonthsWithGrandparent: 'twelve', childMonthsWithOther: 'none', childSupporter: 'parents', releaseSigned: 'no',
};

const SEPTEMBER: Household = {
  ...OLIVIA, parentSpouseApart: 'no', parentSeparationAgreement: 'no', parentMonthsWithGrandparent: 'from1to6',
  childMonthsWithGrandparent: 'from1to6', childMonthsWithOther: 'from7to11',
};

describe('the multigeneration test families', () => {
  it('1: Alicia or Rosa can claim Carlos, and only Alicia can be head of household', () => {
    const result = family(ALICIA);
    const [rosa, alicia] = [choiceOf(result, 'parent'), choiceOf(result, 'grandparent')];
    expect(isDependent(result.parentAsDependent)).toBe(false);
    expect([rosa?.parent.status, rosa?.grandparent.status]).toEqual(['Single', 'Single']);
    expect([alicia?.parent.status, alicia?.grandparent.status]).toEqual(['Single', 'Head of household']);
    expect(whoGets(rosa, 'earnedIncome')).toEqual(['parent']);
    expect(whoGets(alicia, 'earnedIncome')).toEqual(['grandparent']);
    expect(alicia?.needsAgreementFrom).toEqual(['parent']);
    expect(result.otherParent?.outcome).toBe('no');
  });

  it('2: Jill files separately and can get EIC, and the care credit is only through Olivia', () => {
    const result = family(OLIVIA);
    const [jill, olivia] = [choiceOf(result, 'parent'), choiceOf(result, 'grandparent')];
    expect(jill?.parent.status).toBe('Married filing separately');
    expect(whoGets(jill, 'earnedIncome')).toEqual(['parent']);
    expect(whoGets(jill, 'childCare')).toEqual([]);
    expect(whoGets(olivia, 'childCare')).toEqual(['grandparent']);
    expect(olivia?.grandparent.status).toBe('Head of household');
  });

  it('3: separated in September, Olivia is out and the father can claim if Jill agrees', () => {
    const result = family(SEPTEMBER);
    const jill = choiceOf(result, 'parent');
    expect(result.ruledOut.map((r) => r.claimant)).toEqual(['grandparent']);
    expect(result.otherParent?.outcome).toBe('ifParentAgrees');
    expect(whoGets(jill, 'childTaxCredit')).toEqual(['parent']);
    for (const benefit of ['earnedIncome', 'headOfHousehold', 'childCare'] as const) expect(whoGets(jill, benefit)).toEqual([]);
  });

  it('4: with Grace 14, nobody gets the care credit and the father is out', () => {
    const result = family({
      ...OLIVIA, childAge: 'from14to16', parentMonthsWithGrandparent: 'from7to11', childMonthsWithGrandparent: 'from7to11',
      childMonthsWithOther: 'from1to6', childMarried: 'no', childAbleToCare: 'yes', childDrugConviction: 'no',
    });
    expect(result.choices).toHaveLength(2);
    for (const choice of result.choices) expect(whoGets(choice, 'childCare')).toEqual([]);
    expect(result.otherParent?.outcome).toBe('no');
  });

  it('5: with a Form 8332 the father gets the dependency, and EIC stays in the home', () => {
    const result = family({ ...OLIVIA, releaseSigned: 'yes' });
    expect(result.otherParent?.outcome).toBe('byRelease');
    const [jill, olivia] = [choiceOf(result, 'parent'), choiceOf(result, 'grandparent')];
    for (const choice of [jill, olivia]) expect(whoGets(choice, 'childTaxCredit')).toEqual([]);
    expect(whoGets(jill, 'earnedIncome')).toEqual(['parent']);
    expect(whoGets(olivia, 'earnedIncome')).toEqual(['grandparent']);
    expect(whoGets(olivia, 'headOfHousehold')).toEqual(['grandparent']);
  });

  it('6: nobody claims the child of a student parent whose AGI is above the grandparent\'s', () => {
    const result = family({
      ...ALICIA, parentStudent: 'yes', parentSupporter: 'grandparent', grandparentAgiAboveParent: 'no', parentAbleToCare: 'yes',
      parentDrugConviction: 'no', childAbleToCare: 'yes',
    });
    expect(isDependent(result.parentAsDependent)).toBe(true);
    expect(result.choices).toEqual([]);
  });

  it('7: a low-income parent is the grandparent\'s dependent but can still get EIC', () => {
    const result = family({
      ...ALICIA, parentAge: 'over23', parentSupporter: 'grandparent', parentIncomeUnderLimit: 'yes', parentAbleToCare: 'yes',
      parentDrugConviction: 'no', childAbleToCare: 'yes', releaseSigned: 'no',
    });
    const parent = choiceOf(result, 'parent');
    expect(whoGets(parent, 'earnedIncome')).toEqual(['parent']);
    expect(whoGets(parent, 'dependentChild')).toEqual([]);
    expect(parent?.grandparent.status).toBe('Head of household');
    expect(whoGets(choiceOf(result, 'grandparent'), 'dependentChild')).toEqual(['grandparent']);
  });

  it('8: when the parent does not have to file, the grandparent needs no agreement or AGI test', () => {
    const { grandparentAgiAboveParent: _, ...noAgi } = ALICIA;
    const grandparent = choiceOf(family({ ...noAgi, parentMustFile: 'no' }), 'grandparent');
    expect(grandparent?.needsAgreementFrom).toEqual([]);
    expect(whoGets(grandparent, 'dependentChild')).toEqual(['grandparent']);
  });

  it('9: a self-supporting student parent can claim the child but not EIC', () => {
    const rosa = choiceOf(family({ ...ALICIA, parentStudent: 'yes', parentAbleToCare: 'yes' }), 'parent');
    expect(whoGets(rosa, 'childTaxCredit')).toEqual(['parent']);
    expect(whoGets(rosa, 'earnedIncome')).toEqual([]);
  });
});
