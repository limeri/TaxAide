declare const process: { env: Record<string, string | undefined> };
import { RESULT_TABLES } from '../src/benefits/resultTables';
import { Answers } from '../src/model/answers';
import { FACT_CATALOG, factDefinition, type FactId } from '../src/model/factCatalog';
import { PathWalker } from '../src/interview/pathWalker';
import type { DoneWalk } from '../src/interview/walk';

/**
 * Taxpayer profiles for the quick run. Every dependent question is still answered every possible way.
 * Set DC_ALL_TAXPAYERS=1 to answer the taxpayer questions every way too (about 5 minutes).
 */
const PROFILES: Record<string, Partial<Record<FactId, string>>> = {
  singleParent: { tpCitizenship: 'usCitizen', tpHasSsn: 'yes', tpMarried: 'no', spouseDiedRecently: 'no', tpCanBeClaimed: 'no', paidOverHalfHomeCost: 'yes' },
  marriedJointly: { tpCitizenship: 'usCitizen', tpHasSsn: 'yes', tpMarried: 'yes', filingJointly: 'yes', spouseCitizenship: 'residentAlien', spouseHasSsn: 'no', tpCanBeClaimed: 'no' },
  marriedApart: { tpCitizenship: 'residentAlien', tpHasSsn: 'yes', tpMarried: 'yes', filingJointly: 'no', livedApartFromSpouse: 'yes', spouseNonresidentAlien: 'no', tpCanBeClaimed: 'no', paidOverHalfHomeCost: 'yes' },
  marriedTogetherSeparate: { tpCitizenship: 'usCitizen', tpHasSsn: 'yes', tpMarried: 'yes', filingJointly: 'no', livedApartFromSpouse: 'no', spouseNonresidentAlien: 'no', tpCanBeClaimed: 'no', paidOverHalfHomeCost: 'no' },
  youngTaxpayer: { tpCitizenship: 'usCitizen', tpHasSsn: 'yes', tpMarried: 'no', spouseDiedRecently: 'no', tpCanBeClaimed: 'yes', tpIsQualifyingChildOfAnother: 'yes', paidOverHalfHomeCost: 'no' },
  widowWithItin: { tpCitizenship: 'nonresidentAlien', tpHasSsn: 'no', tpMarried: 'no', spouseDiedRecently: 'yes', tpCanBeClaimed: 'no', paidOverHalfHomeCost: 'yes' },
};

/**
 * Answers every question every possible way (depth first). Each finished route is handed to visit, which
 * checks it ends at a result with an explanation for every benefit that isn't YES.
 * @param visit - Checks one finished route.
 * @param asked - Receives every question asked or worked out on some route.
 * @param profile - Taxpayer answers to hold fixed; empty answers the taxpayer questions every way too.
 * @returns How many routes were explored.
 * @throws {Error} When a question is asked twice on one route.
 * @throws {ChartError} When the chart tables are broken.
 */
function exploreAll(visit: (done: DoneWalk) => void, asked: Set<FactId>, profile: Partial<Record<FactId, string>> = {}): number {
  const walker = new PathWalker();
  const answers = new Answers();
  for (const [fact, value] of Object.entries(profile)) answers.set(fact as FactId, value!);
  for (const fact of Object.keys(profile) as FactId[]) asked.add(fact);
  let routes = 0;
  // Tries every answer to the next question, then backs it out; seen is the route's questions so far.
  const explore = (depth: number, seen: FactId[]) => {
    const walk = walker.walk(answers);
    for (const fact of walk.answers.inferred.keys()) asked.add(fact);
    if (walk.kind === 'done') { routes++; visit(walk); return; }
    if (seen.includes(walk.fact)) throw new Error(`"${walk.fact}" was asked twice on one route: ${seen.join(' > ')}`);
    asked.add(walk.fact);
    for (const option of factDefinition(walk.fact).options) {
      answers.set(walk.fact, option.value);
      explore(depth + 1, [...seen, walk.fact]);
      answers.remove(walk.fact);
    }
  };
  explore(0, []);
  return routes;
}

describe('every route through the calculator', () => {
  const reachedResults = new Set<string>();
  const asked = new Set<FactId>();
  const problems: string[] = [];
  // Records each route's result box and any benefit missing or left unexplained.
  const check = (done: DoneWalk) => {
    reachedResults.add(done.resultId);
    if (done.verdicts.length !== 11) problems.push(`${done.resultId}: ${done.verdicts.length} benefits`);
    for (const v of done.verdicts) {
      if (v.verdict !== 'yes' && v.reasons.length === 0) problems.push(`${done.resultId} ${v.benefit} is ${v.verdict} with no reason`);
    }
  };
  const routes = process.env.DC_ALL_TAXPAYERS
    ? exploreAll(check, asked)
    : Object.values(PROFILES).reduce((sum, profile) => sum + exploreAll(check, asked, profile), 0);

  it('ends every route at a result with all 11 benefits explained', () => {
    expect(routes).toBeGreaterThan(1000);
    expect(problems.slice(0, 10)).toEqual([]);
  });

  it('reaches every result box', () => {
    expect(Object.keys(RESULT_TABLES).filter((id) => !reachedResults.has(id))).toEqual([]);
  });

  it('asks (or works out) every question in the catalog on some route', () => {
    expect((Object.keys(FACT_CATALOG) as FactId[]).filter((id) => !asked.has(id))).toEqual([]);
  });
});
