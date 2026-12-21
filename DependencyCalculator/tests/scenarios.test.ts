import { runScenario, verdictsOf } from './scenario';

/** The Colorado calculator's starting setup: married filing jointly, a son aged 1-12 who lived with them all year. */
const COLORADO_DEFAULT = {
  tpCitizenship: 'usCitizen', tpHasSsn: 'yes', tpMarried: 'yes', filingJointly: 'yes',
  spouseCitizenship: 'usCitizen', spouseHasSsn: 'yes', tpCanBeClaimed: 'no',
  depCitizenship: 'usCitizen', relationship: 'child', depAge: 'from1to12', olderThanYou: 'no',
  monthsWithYou: 'twelve', qualifyingChildOfAnother: 'no',
  parentsLivedApart: 'no', depGaveOverHalfOwnSupport: 'no', depHasSsn: 'yes', drugConviction: 'no',
} as const;

describe('typical cases', () => {
  it('matches the Colorado calculator for its default married-filing-jointly family', () => {
    const result = runScenario(COLORADO_DEFAULT);
    expect(result.walk.resultId).toBe('1.35');
    expect(verdictsOf(result)).toEqual({
      dependentChild: 'yes', dependentRelative: 'no', headOfHousehold: 'no', survivingSpouse: 'no',
      childCare: 'yes', medical: 'yes', childTaxCredit: 'yes', otherDependents: 'no', earnedIncome: 'yes',
      lifetimeLearning: 'yes', americanOpportunity: 'yes',
    });
  });

  it('gives a single parent head of household', () => {
    const result = runScenario({ ...COLORADO_DEFAULT, tpMarried: 'no', spouseDiedRecently: 'no', paidOverHalfHomeCost: 'yes' });
    expect(verdictsOf(result).headOfHousehold).toBe('yes');
  });

  it('switches a 17-year-old to the credit for other dependents', () => {
    const result = runScenario({ ...COLORADO_DEFAULT, depAge: 'seventeen', depFilesJointly: 'no', incapableOfSelfCare: 'no' });
    const verdicts = verdictsOf(result);
    expect(verdicts.childTaxCredit).toBe('no');
    expect(verdicts.otherDependents).toBe('yes');
    expect(verdicts.childCare).toBe('no');
  });

  it('makes a parent who qualifies through Chart 2 a qualifying relative', () => {
    const result = runScenario({
      ...COLORADO_DEFAULT, relationship: 'parent', qualifyingChildOfAnother: 'no', youGaveOverHalfSupport: 'yes', depFilesJointly: 'no',
      incomeUnderLimit: 'yes', monthsWithYou: 'none', incapableOfSelfCare: 'no',
    });
    expect(result.walk.resultId).toBe('2.25');
    expect(verdictsOf(result).dependentRelative).toBe('yes');
  });
});

describe('special cases', () => {
  const SINGLE = { ...COLORADO_DEFAULT, tpMarried: 'no', spouseDiedRecently: 'no', paidOverHalfHomeCost: 'yes' } as const;

  it('sends someone who loses the tiebreaker to Block A, with medical a MAYBE for a parent', () => {
    const result = runScenario({
      ...SINGLE, qualifyingChildOfAnother: 'yes', youAreParent: 'yes', otherClaimantIsParent: 'yes', parentsFileTogether: 'no',
      livedLongerWith: 'withOtherParent', tiebreakerWinnerAgreed: 'no', noncustodialParent: 'no',
    });
    expect(result.walk.resultId).toBe('1.38');
    const verdicts = verdictsOf(result);
    expect(verdicts.medical).toBe('maybe');
    expect(verdicts.earnedIncome).toBe('no');
    expect(result.walk.path.map((s) => s.because).filter(Boolean)).toContain('Someone else wins the tiebreaker for {dep}.');
  });

  it('lets a noncustodial parent with Form 8332 claim the child (Block B, box 52)', () => {
    const result = runScenario({
      ...SINGLE, monthsWithYou: 'none', noncustodialParent: 'yes', parentsSeparated: 'yes',
      parentsGaveHalfSupport: 'yes', inParentsCustody: 'yes', decreeLetsYouClaim: 'no', hasForm8332: 'yes',
    });
    expect(result.walk.resultId).toBe('1.52');
    const verdicts = verdictsOf(result);
    expect(verdicts.childTaxCredit).toBe('yes');
    expect(verdicts.headOfHousehold).toBe('no');
    expect(verdicts.earnedIncome).toBe('no');
  });

  it('gives a taxpayer who can be claimed by someone else Block C', () => {
    const result = runScenario({ ...SINGLE, tpCanBeClaimed: 'yes', tpIsQualifyingChildOfAnother: 'no', depMarried: 'no', incapableOfSelfCare: 'no', noncustodialParentClaims: 'no' });
    expect(result.walk.resultId).toBe('1.55');
    const verdicts = verdictsOf(result);
    expect(verdicts.dependentChild).toBe('no');
    expect(verdicts.headOfHousehold).toBe('yes');
    expect(verdicts.earnedIncome).toBe('yes');
    expect(verdicts.childCare).toBe('no');
  });

  it('makes child care a MAYBE for a 13-year-old', () => {
    const result = runScenario({ ...COLORADO_DEFAULT, depAge: 'thirteen', incapableOfSelfCare: 'no' });
    expect(verdictsOf(result).childCare).toBe('maybe');
  });

  it('rules out education credits when married filing separately and living together', () => {
    const result = runScenario({
      ...COLORADO_DEFAULT, filingJointly: 'no', livedApartFromSpouse: 'no', spouseNonresidentAlien: 'no', paidOverHalfHomeCost: 'yes',
    });
    const verdicts = verdictsOf(result);
    expect(verdicts.lifetimeLearning).toBe('no');
    expect(verdicts.headOfHousehold).toBe('no');
    expect(verdicts.earnedIncome).toBe('maybe');
  });

  it('never makes a spouse a dependent', () => {
    const result = runScenario({ ...COLORADO_DEFAULT, relationship: 'spouse', incapableOfSelfCare: 'yes' });
    expect(result.walk.resultId).toBe('spouse');
    const verdicts = verdictsOf(result);
    expect(verdicts.dependentChild).toBe('no');
    expect(verdicts.dependentRelative).toBe('no');
    expect(verdicts.childCare).toBe('yes');
  });

  it('turns a friend who lived with you all year into a qualifying relative without HOH', () => {
    const result = runScenario({
      ...SINGLE, relationship: 'other', monthsWithYou: 'twelve', depFilesJointly: 'no', youGaveOverHalfSupport: 'yes', incomeUnderLimit: 'yes',
      incapableOfSelfCare: 'no', depHasSsn: 'yes',
    });
    expect(result.walk.resultId).toBe('2.24');
    const verdicts = verdictsOf(result);
    expect(verdicts.dependentRelative).toBe('yes');
    expect(verdicts.otherDependents).toBe('yes');
    expect(verdicts.headOfHousehold).toBe('no');
  });
});

describe('cases checked against the Colorado calculator (v9.01) on 12/21/2026', () => {
  const SINGLE = { ...COLORADO_DEFAULT, tpMarried: 'no', spouseDiedRecently: 'no', paidOverHalfHomeCost: 'yes' } as const;

  it('unmarried parent: same as Colorado except QSS, which Colorado shows YES without asking about a spouse\'s death', () => {
    expect(verdictsOf(runScenario(SINGLE))).toEqual({
      dependentChild: 'yes', dependentRelative: 'no', headOfHousehold: 'yes', survivingSpouse: 'no',
      childCare: 'yes', medical: 'yes', childTaxCredit: 'yes', otherDependents: 'no', earnedIncome: 'yes',
      lifetimeLearning: 'yes', americanOpportunity: 'yes',
    });
  });

  it('17-year-old: matches Colorado', () => {
    const verdicts = verdictsOf(runScenario({ ...SINGLE, depAge: 'seventeen', depFilesJointly: 'no', incapableOfSelfCare: 'no' }));
    expect([verdicts.childCare, verdicts.childTaxCredit, verdicts.otherDependents]).toEqual(['no', 'no', 'yes']);
  });

  it('parent who lived with you all year: matches Colorado', () => {
    const result = runScenario({
      ...SINGLE, relationship: 'parent', depAge: 'over23', depFilesJointly: 'no', youGaveOverHalfSupport: 'yes', incomeUnderLimit: 'yes',
      qualifyingChildOfAnother: 'no', incapableOfSelfCare: 'no',
    });
    expect(verdictsOf(result)).toEqual({
      dependentChild: 'no', dependentRelative: 'yes', headOfHousehold: 'yes', survivingSpouse: 'no',
      childCare: 'no', medical: 'yes', childTaxCredit: 'no', otherDependents: 'yes', earnedIncome: 'no',
      lifetimeLearning: 'yes', americanOpportunity: 'yes',
    });
  });
});

describe('tiebreaker (Chart 1, box 17)', () => {
  const CONTESTED = { ...COLORADO_DEFAULT, qualifyingChildOfAnother: 'yes', letSomeoneElseClaim: 'no' } as const;
  const boxAfter17 = (script: Record<string, string>) =>
    runScenario({ ...CONTESTED, tiebreakerWinnerAgreed: 'no', noncustodialParent: 'no', ...script })
      .walk.path.find((step) => step.boxId === '1.17')!.answer;

  it('rule 1: a parent wins over a non-parent', () => {
    expect(boxAfter17({ youAreParent: 'yes', otherClaimantIsParent: 'no' })).toBe(true);
    expect(boxAfter17({ youAreParent: 'no', otherClaimantIsParent: 'yes' })).toBe(false);
  });

  it('rule 2: parents filing one joint return win', () => {
    expect(boxAfter17({ youAreParent: 'yes', otherClaimantIsParent: 'yes', parentsFileTogether: 'yes' })).toBe(true);
  });

  it('rule 3: between parents, longer residency wins, then the higher AGI', () => {
    const parents = { youAreParent: 'yes', otherClaimantIsParent: 'yes', parentsFileTogether: 'no' };
    expect(boxAfter17({ ...parents, livedLongerWith: 'withYou' })).toBe(true);
    expect(boxAfter17({ ...parents, livedLongerWith: 'withOtherParent' })).toBe(false);
    expect(boxAfter17({ ...parents, livedLongerWith: 'same', agiHigherThanOtherParent: 'yes' })).toBe(true);
    expect(boxAfter17({ ...parents, livedLongerWith: 'same', agiHigherThanOtherParent: 'no' })).toBe(false);
  });

  it('rule 4: with no parent involved, the highest AGI wins', () => {
    expect(boxAfter17({ youAreParent: 'no', otherClaimantIsParent: 'no', agiHighest: 'yes' })).toBe(true);
    expect(boxAfter17({ youAreParent: 'no', otherClaimantIsParent: 'no', agiHighest: 'no' })).toBe(false);
  });
});

describe('young dependents', () => {
  it('never asks whether a child 13 or younger is married or filing jointly', () => {
    for (const depAge of ['bornThisYear', 'from1to12', 'thirteen']) {
      const result = runScenario({ ...COLORADO_DEFAULT, depAge, incapableOfSelfCare: 'no' });
      expect(result.walk.used).not.toContain('depFilesJointly');
      expect(result.walk.used).not.toContain('depMarried');
    }
  });

  it('still asks a 14-year-old about a joint return', () => {
    expect(() => runScenario({ ...COLORADO_DEFAULT, depAge: 'from14to16' })).toThrow(/depFilesJointly/);
  });
});
