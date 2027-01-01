import { Interview } from '../src/interview/interview';
import type { QuestionState } from '../src/interview/interviewStates';
import { finishScenario, runScenario, verdictsOf } from './scenario';

/** The Colorado calculator's starting setup: married filing jointly, a son aged 1-12 who lived with them all year. */
const COLORADO_DEFAULT = {
  tpCitizenship: 'usCitizen', tpHasSsn: 'yes', tpMarried: 'yes', filingJointly: 'yes',
  spouseCitizenship: 'usCitizen', spouseHasSsn: 'yes', tpCanBeClaimed: 'no',
  depCitizenship: 'usCitizen', relationship: 'child', depAge: 'from1to12', olderThanYou: 'no',
  monthsWithYou: 'twelve', qualifyingChildOfAnother: 'no',
  parentsLivedApart: 'no', depGaveOverHalfOwnSupport: 'no', depHasSsn: 'yes', drugConviction: 'no',
  tpIsQualifyingChildOfAnother: 'no',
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
    const result = runScenario({ ...COLORADO_DEFAULT, depAge: 'seventeen', depFilesJointly: 'no', ableToCareForSelf: 'yes' });
    const verdicts = verdictsOf(result);
    expect(verdicts.childTaxCredit).toBe('no');
    expect(verdicts.otherDependents).toBe('yes');
    expect(verdicts.childCare).toBe('no');
  });

  it('makes a parent who qualifies through Chart 2 a qualifying relative', () => {
    const result = runScenario({
      ...COLORADO_DEFAULT, relationship: 'parent', qualifyingChildOfAnother: 'no', youGaveOverHalfSupport: 'yes', depFilesJointly: 'no',
      incomeUnderLimit: 'yes', monthsWithYou: 'none', ableToCareForSelf: 'yes',
    });
    expect(result.walk.resultId).toBe('2.25');
    expect(verdictsOf(result).dependentRelative).toBe('yes');
  });
});

describe('special cases', () => {
  const SINGLE = { ...COLORADO_DEFAULT, tpMarried: 'no', spouseDiedRecently: 'no', paidOverHalfHomeCost: 'yes' } as const;

  it('sends someone who loses the tiebreaker to Block A, with medical a MAYBE for a parent', () => {
    const result = runScenario({
      ...SINGLE, qualifyingChildOfAnother: 'yes', otherClaimantIsParent: 'yes',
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
    const result = runScenario({ ...SINGLE, tpCanBeClaimed: 'yes', tpIsQualifyingChildOfAnother: 'no', depMarried: 'no', ableToCareForSelf: 'yes', noncustodialParentClaims: 'no' });
    expect(result.walk.resultId).toBe('1.55');
    const verdicts = verdictsOf(result);
    expect(verdicts.dependentChild).toBe('no');
    expect(verdicts.headOfHousehold).toBe('yes');
    expect(verdicts.earnedIncome).toBe('yes');
    expect(verdicts.childCare).toBe('no');
  });

  it('makes child care a MAYBE for a 13-year-old', () => {
    const result = runScenario({ ...COLORADO_DEFAULT, depAge: 'thirteen', ableToCareForSelf: 'yes' });
    expect(verdictsOf(result).childCare).toBe('maybe');
  });

  it('rules out education credits when married filing separately and living together', () => {
    const result = runScenario({
      ...COLORADO_DEFAULT, filingJointly: 'no', livedApartFromSpouse: 'no', spouseNonresidentAlien: 'no', paidOverHalfHomeCost: 'yes',
      separationAgreement: 'no',
    });
    const verdicts = verdictsOf(result);
    expect(verdicts.lifetimeLearning).toBe('no');
    expect(verdicts.headOfHousehold).toBe('no');
    expect(verdicts.earnedIncome).toBe('no');
  });

  it('allows EIC when filing separately with a separation agreement', () => {
    const result = runScenario({
      ...COLORADO_DEFAULT, filingJointly: 'no', livedApartFromSpouse: 'no', separationAgreement: 'yes',
      spouseNonresidentAlien: 'no', paidOverHalfHomeCost: 'yes',
    });
    expect(verdictsOf(result).earnedIncome).toBe('yes');
  });

  it('rules out EIC for a self-supporting student who lives with a parent, though no one can claim the student', () => {
    const verdicts = verdictsOf(runScenario({ ...SINGLE, tpIsQualifyingChildOfAnother: 'yes' }));
    expect(verdicts.dependentChild).toBe('yes');
    expect(verdicts.childTaxCredit).toBe('yes');
    expect(verdicts.earnedIncome).toBe('no');
  });

  it('never asks a couple filing jointly whether they are a qualifying child for EIC', () => {
    expect(runScenario(COLORADO_DEFAULT).walk.answers.listed).not.toContain('tpIsQualifyingChildOfAnother');
  });

  it('never makes a spouse a dependent', () => {
    const result = runScenario({ ...COLORADO_DEFAULT, relationship: 'spouse', ableToCareForSelf: 'no' });
    expect(result.walk.resultId).toBe('spouse');
    const verdicts = verdictsOf(result);
    expect(verdicts.dependentChild).toBe('no');
    expect(verdicts.dependentRelative).toBe('no');
    expect(verdicts.childCare).toBe('yes');
  });

  it('turns a friend who lived with you all year into a qualifying relative without HOH', () => {
    const result = runScenario({
      ...SINGLE, relationship: 'other', monthsWithYou: 'twelve', depFilesJointly: 'no', youGaveOverHalfSupport: 'yes', incomeUnderLimit: 'yes',
      ableToCareForSelf: 'yes', depHasSsn: 'yes',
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
    const verdicts = verdictsOf(runScenario({ ...SINGLE, depAge: 'seventeen', depFilesJointly: 'no', ableToCareForSelf: 'yes' }));
    expect([verdicts.childCare, verdicts.childTaxCredit, verdicts.otherDependents]).toEqual(['no', 'no', 'yes']);
  });

  it('parent who lived with you all year: matches Colorado', () => {
    const result = runScenario({
      ...SINGLE, relationship: 'parent', depAge: 'over23', depFilesJointly: 'no', youGaveOverHalfSupport: 'yes', incomeUnderLimit: 'yes',
      qualifyingChildOfAnother: 'no', ableToCareForSelf: 'yes',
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
  const GRANDCHILD = { relationship: 'grandchild', agiHighest: 'no' } as const;
  // Runs a contested case and returns box 17's answer: true when you win the tiebreaker.
  const boxAfter17 = (script: Record<string, string>) =>
    runScenario({ ...CONTESTED, tiebreakerWinnerAgreed: 'no', noncustodialParent: 'no', ...script })
      .walk.path.find((step) => step.boxId === '1.17')!.answer;

  it('rule 1: a parent wins over a non-parent', () => {
    expect(boxAfter17({ otherClaimantIsParent: 'no' })).toBe(true);
    expect(boxAfter17({ ...GRANDCHILD, otherClaimantIsParent: 'yes' })).toBe(false);
  });

  it('rule 3: between parents, longer residency wins, then the higher AGI', () => {
    const parents = { otherClaimantIsParent: 'yes' };
    expect(boxAfter17({ ...parents, livedLongerWith: 'withYou' })).toBe(true);
    expect(boxAfter17({ ...parents, livedLongerWith: 'withOtherParent' })).toBe(false);
    expect(boxAfter17({ ...parents, livedLongerWith: 'same', agiHigherThanOtherParent: 'yes' })).toBe(true);
    expect(boxAfter17({ ...parents, livedLongerWith: 'same', agiHigherThanOtherParent: 'no' })).toBe(false);
  });

  it('rule 4: with no parent involved, the highest AGI wins', () => {
    expect(boxAfter17({ ...GRANDCHILD, otherClaimantIsParent: 'no', agiHighest: 'yes' })).toBe(true);
    expect(boxAfter17({ ...GRANDCHILD, otherClaimantIsParent: 'no', agiHighest: 'no' })).toBe(false);
  });
});

describe('young dependents', () => {
  it('never asks whether a child 13 or younger is married or filing jointly', () => {
    for (const depAge of ['bornThisYear', 'from1to12', 'thirteen']) {
      const result = runScenario({ ...COLORADO_DEFAULT, depAge, ableToCareForSelf: 'yes' });
      expect(result.walk.answers.used).not.toContain('depFilesJointly');
      expect(result.walk.answers.used).not.toContain('depMarried');
    }
  });

  it('still asks a 14-year-old about a joint return', () => {
    expect(() => runScenario({ ...COLORADO_DEFAULT, depAge: 'from14to16' })).toThrow(/depFilesJointly/);
  });
});

describe('questions earlier answers already settle', () => {
  // Runs the default family with changes and returns the questions actually asked.
  const askedFor = (script: Record<string, string>) => runScenario({ ...COLORADO_DEFAULT, ...script }).walk.answers.used;
  // The questions a dependent 13 or older is asked that the default 1-to-12-year-old isn't.
  const OVER_12 = { depMarried: 'no', depFilesJointly: 'no', ableToCareForSelf: 'yes' };

  it('does not ask whether a child, stepchild or grandchild is older than you', () => {
    for (const relationship of ['child', 'stepchild', 'grandchild']) {
      expect(askedFor({ relationship })).not.toContain('olderThanYou');
    }
    expect(askedFor({ ...OVER_12, relationship: 'nieceNephew', depAge: 'seventeen' })).toContain('olderThanYou');
  });

  it('does not ask whether anyone 16 or younger is older than you (issue 1)', () => {
    const relatives = ['fosterChild', 'sibling', 'nieceNephew', 'siblingDescendant', 'stepsibling', 'stepsiblingDescendant'];
    for (const relationship of relatives) {
      for (const depAge of ['bornThisYear', 'from1to12', 'thirteen', 'from14to16']) {
        expect(askedFor({ ...OVER_12, relationship, depAge })).not.toContain('olderThanYou');
      }
      expect(askedFor({ ...OVER_12, relationship, depAge: 'seventeen' })).toContain('olderThanYou');
    }
  });

  it('asks a worked-out answer when it is pressed, and uses the answer given instead', () => {
    const script = { ...COLORADO_DEFAULT, ...OVER_12, relationship: 'nieceNephew', depAge: 'from14to16', disabled: 'yes' };
    const interview = new Interview();
    interview.begin({ taxYear: 2026, taxpayerName: 'Pat', dependentName: 'Sam' });
    expect(finishScenario(interview, script).walk.answers.inferred.get('olderThanYou')).toBe('no');

    interview.change('olderThanYou');
    expect((interview.state as QuestionState).walk.fact).toBe('olderThanYou');
    const { walk } = finishScenario(interview, { ...script, olderThanYou: 'yes' });
    expect(walk.answers.inferred.has('olderThanYou')).toBe(false);
    expect(walk.answers.used).toContain('olderThanYou');
    expect(walk.path.find((step) => step.boxId === '1.10')!.answer).toBe(false);
  });

  it('does not ask whether you are the parent, or a non-parent whether they are the noncustodial parent', () => {
    const contested = { qualifyingChildOfAnother: 'yes', otherClaimantIsParent: 'yes', livedLongerWith: 'withOtherParent',
      tiebreakerWinnerAgreed: 'no', noncustodialParent: 'no', agiHighest: 'no' };
    expect(askedFor({ ...contested, relationship: 'grandchild', parentsLivedApart: 'no', depGaveOverHalfOwnSupport: 'no' }))
      .not.toContain('noncustodialParent');
  });

  it('knows a parent who is not filing jointly files separately and had custody (boxes 30 and 31)', () => {
    const used = runScenario({ ...COLORADO_DEFAULT, tpMarried: 'no', spouseDiedRecently: 'no', paidOverHalfHomeCost: 'yes',
      parentsLivedApart: 'yes', parentsGaveOverHalfSupport: 'yes', noncustodialHasRelease: 'no', depGaveOverHalfOwnSupport: 'no' }).walk.answers.used;
    expect(used).not.toContain('parentsFileSeparately');
    expect(used).not.toContain('inParentsCustody');
  });

  it('knows a child you are adopting who lived with you all year lived with you 12 months', () => {
    const used = runScenario({ ...COLORADO_DEFAULT, depCitizenship: 'none', adopting: 'yes', ableToCareForSelf: 'yes' }).walk.answers.used;
    expect(used).not.toContain('monthsWithYou');
  });

  it('lists the worked-out answers, marked as inferred', () => {
    const { answers } = runScenario({ ...COLORADO_DEFAULT, relationship: 'grandchild', qualifyingChildOfAnother: 'yes',
      otherClaimantIsParent: 'yes', tiebreakerWinnerAgreed: 'no' }).walk;
    expect(answers.listed).toContain('olderThanYou');
    expect(answers.inferred.get('olderThanYou')).toBe('no');
    expect(answers.inferred.get('youAreParent')).toBe('no');
    expect(answers.inferred.get('noncustodialParent')).toBe('no');
    expect(answers.used).not.toContain('youAreParent');
  });

  it('works out custody at box 43 for a parent the child lived with 7 months or more', () => {
    const { answers } = runScenario({ ...COLORADO_DEFAULT, monthsWithYou: 'from7to11', qualifyingChildOfAnother: 'yes',
      otherClaimantIsParent: 'yes', livedLongerWith: 'withOtherParent', tiebreakerWinnerAgreed: 'no', noncustodialParent: 'yes',
      parentsSeparated: 'yes', parentsGaveHalfSupport: 'yes', decreeLetsYouClaim: 'no', hasForm8332: 'no' }).walk;
    expect(answers.inferred.get('inParentsCustody')).toBe('yes');
  });

  it('still asks about custody when the child lived with you 6 months or less', () => {
    expect(() => runScenario({ ...COLORADO_DEFAULT, monthsWithYou: 'from1to6', noncustodialParent: 'yes',
      parentsSeparated: 'yes', parentsGaveHalfSupport: 'yes' })).toThrow(/inParentsCustody/);
  });

  it('gives the care credit for a 13-year-old who is not able to care for themselves', () => {
    expect(verdictsOf(runScenario({ ...COLORADO_DEFAULT, depAge: 'thirteen', ableToCareForSelf: 'no' })).childCare).toBe('yes');
    expect(verdictsOf(runScenario({ ...COLORADO_DEFAULT, depAge: 'thirteen', ableToCareForSelf: 'yes' })).childCare).toBe('maybe');
  });
});
