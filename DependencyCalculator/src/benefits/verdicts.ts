import type { AnswerReader } from '../model/answers';
import type { BoxId } from '../chart/box';
import { ChartError } from '../chart/chart';
import { BENEFITS, type BenefitId } from './benefit';
import type { Condition } from './check';
import { RESULT_TABLES, type ResultTable } from './resultTables';

/** Works out the YES / NO / MAYBE verdict for each of the 11 benefits at a result box. */

/** One benefit's answer on the results page. */
export type Verdict = 'yes' | 'no' | 'maybe';

/** One row of the results: a benefit, its verdict, and why it isn't a plain YES. */
export interface BenefitVerdict {
  readonly benefit: BenefitId;
  readonly verdict: Verdict;
  readonly reasons: readonly string[];
}

/**
 * Looks up a result box's benefit table.
 * @param resultId - The result box id, such as "1.35".
 * @returns Its headline and the conditions on each benefit.
 * @throws {ChartError} When the result box has no table.
 */
export function resultTable(resultId: BoxId): ResultTable {
  const table = RESULT_TABLES[resultId];
  if (!table) throw new ChartError(`Result box "${resultId}" has no benefit table in src/benefits/resultTables.ts.`);
  return table;
}

/**
 * Works out all 11 benefits for a result box.
 * @param resultId - The result box the chart walk stopped at.
 * @param resultLabel - How that box is named on screen, for the reason on benefits it leaves out.
 * @param answers - Reads the answers.
 * @returns One verdict per benefit, in the order the results page shows them.
 * @throws {NeedsAnswer} When a condition needs a follow-up question answered.
 * @throws {ChartError} When the result box has no table.
 */
export function judgeBenefits(resultId: BoxId, resultLabel: string, answers: AnswerReader): BenefitVerdict[] {
  const rules = resultTable(resultId).rules;
  return BENEFITS.map(({ id }) => {
    const conditions = rules[id];
    return conditions ? judge(id, conditions, answers) : notListed(id, rules, resultLabel);
  });
}

/**
 * Gives NO for a benefit the result box leaves out. The two dependent rows get a plainer reason when the
 * other one applies.
 * @param benefit - The benefit left out.
 * @param rules - The result box's rules, to see whether the other dependent row applies.
 * @param resultLabel - How the result box is named on screen.
 * @returns The NO verdict with its reason.
 */
function notListed(benefit: BenefitId, rules: ResultTable['rules'], resultLabel: string): BenefitVerdict {
  const reason =
    benefit === 'dependentRelative' && rules.dependentChild ? '{Dep} is your qualifying child, so is not also a qualifying relative.'
    : benefit === 'dependentChild' && rules.dependentRelative ? '{Dep} is not your qualifying child, but is your qualifying relative.'
    : `The chart's result (${resultLabel}) does not include this benefit.`;
  return { benefit, verdict: 'no', reasons: [reason] };
}

/**
 * Runs one benefit's conditions in order. It stops at the first failure, so no question is asked that
 * can't change the answer; every "maybe" reason is kept.
 * @param benefit - The benefit being judged.
 * @param conditions - Its conditions, in order.
 * @param answers - Reads the answers.
 * @returns NO with the failure's reason, MAYBE with the doubts, or YES.
 * @throws {NeedsAnswer} When a condition needs an answer not given yet.
 */
function judge(benefit: BenefitId, conditions: readonly Condition[], answers: AnswerReader): BenefitVerdict {
  const doubts: string[] = [];
  for (const condition of conditions) {
    const check = condition(answers);
    if (check.outcome === 'fail') return { benefit, verdict: 'no', reasons: [check.why] };
    if (check.outcome === 'maybe') doubts.push(check.why);
  }
  return { benefit, verdict: doubts.length ? 'maybe' : 'yes', reasons: doubts };
}
