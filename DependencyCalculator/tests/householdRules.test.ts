import { BENEFITS } from '../src/benefits/benefit';
import { HOUSEHOLD_FACTS, householdFact, type HouseholdFactId } from '../src/household/householdFacts';
import { isDependent, type HouseholdDone } from '../src/household/householdResult';
import { finish, whoGets, type Household } from './household';

/** Rules that must hold for every household, checked over many made-up ones. */

describe('many made-up households', () => {
  const asked = new Set<HouseholdFactId>();
  let seed = 20270101;
  // A small repeatable random number generator, so a failure can be run again.
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const households = Array.from({ length: 20000 }, () => {
    const answers: Household = {};
    const result = finish((fact) => {
      asked.add(fact);
      const options = householdFact(fact).options;
      return (answers[fact] = options[Math.floor(random() * options.length)]!.value);
    });
    return { answers, result };
  });
  /** Collects the first few households that break a rule, with their answers. */
  const breaking = (breaks: (result: HouseholdDone) => boolean) => households.filter(({ result }) => breaks(result)).slice(0, 2).map((x) => x.answers);

  it('asks every household question at some point', () => {
    expect((Object.keys(HOUSEHOLD_FACTS) as HouseholdFactId[]).filter((id) => !asked.has(id))).toEqual([]);
  });

  it('never gives both adults the same benefit for the child', () => {
    const shared = BENEFITS.map((b) => b.id).filter((id) => id !== 'medical');
    expect(breaking((r) => r.choices.some((c) => shared.some((id) => whoGets(c, id).length > 1)))).toEqual([]);
  });

  it('never lets a parent who is a dependent claim the child as one', () => {
    const broken = households.filter(({ answers, result }) => answers.grandparentMustFile === 'yes' &&
      isDependent(result.parentAsDependent) && result.choices.some((c) => isDependent(c.parent.claim)));
    expect(broken.slice(0, 2).map((x) => x.answers)).toEqual([]);
  });

  it('never gives the dependency to the home and, through Form 8332, to the other parent', () => {
    expect(breaking((r) => r.otherParent?.outcome === 'byRelease' &&
      r.choices.some((c) => isDependent(c.parent.claim) || isDependent(c.grandparent.claim)))).toEqual([]);
  });
});
