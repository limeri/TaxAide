import type { AnswerReader } from '../model/answers';
import type { BoxId } from '../chart/box';
import { ChartError } from '../chart/chart';
import { BENEFITS, type BenefitId } from './benefit';
import type { Condition } from './check';
import { RESULT_TABLES, type ResultTable } from './resultTables';

export type Verdict = 'yes' | 'no' | 'maybe';

/** One row of the results: a benefit, its verdict, and why it isn't a plain YES. */
export interface BenefitVerdict {
  readonly benefit: BenefitId;
  readonly verdict: Verdict;
  readonly reasons: readonly string[];
}

export function resultTable(resultId: BoxId): ResultTable {
  const table = RESULT_TABLES[resultId];
  if (!table) throw new ChartError(`Result box "${resultId}" has no benefit table in src/benefits/resultTables.ts.`);
  return table;
}

/** Works out all 11 benefits for a result box. May throw NeedsAnswer to ask a follow-up question. */
export function judgeBenefits(resultId: BoxId, resultLabel: string, answers: AnswerReader): BenefitVerdict[] {
  const rules = resultTable(resultId).rules;
  return BENEFITS.map(({ id }) => {
    const conditions = rules[id];
    return conditions ? judge(id, conditions, answers) : notListed(id, rules, resultLabel);
  });
}

/** A benefit the result box leaves out. The two dependent rows get a plainer reason when the other one applies. */
function notListed(benefit: BenefitId, rules: ResultTable['rules'], resultLabel: string): BenefitVerdict {
  const reason =
    benefit === 'dependentRelative' && rules.dependentChild ? '{Dep} is your qualifying child, so is not also a qualifying relative.'
    : benefit === 'dependentChild' && rules.dependentRelative ? '{Dep} is not your qualifying child, but is your qualifying relative.'
    : `The chart's result (${resultLabel}) does not include this benefit.`;
  return { benefit, verdict: 'no', reasons: [reason] };
}

/** Stops at the first failed condition, so no question is asked that can't change the answer. */
function judge(benefit: BenefitId, conditions: readonly Condition[], answers: AnswerReader): BenefitVerdict {
  const doubts: string[] = [];
  for (const condition of conditions) {
    const check = condition(answers);
    if (check.outcome === 'fail') return { benefit, verdict: 'no', reasons: [check.why] };
    if (check.outcome === 'maybe') doubts.push(check.why);
  }
  return { benefit, verdict: doubts.length ? 'maybe' : 'yes', reasons: doubts };
}
