import type { AnswerReader } from '../model/answers';
import type { FactId } from '../model/factCatalog';

/** The outcome of one condition on a benefit; why is shown when it is not a pass. */
export type Check =
  | { readonly outcome: 'pass' }
  | { readonly outcome: 'fail' | 'maybe'; readonly why: string };

/** One test a benefit must pass. It reads answers, and may ask for more through NeedsAnswer. */
export type Condition = (answers: AnswerReader) => Check;

export const PASS: Check = { outcome: 'pass' };

export function fail(why: string): Check {
  return { outcome: 'fail', why };
}

export function maybe(why: string): Check {
  return { outcome: 'maybe', why };
}

/** A condition that always fails, for a benefit the result box rules out with its own explanation. */
export function never(why: string): Condition {
  return () => fail(why);
}

export function requireYes(id: FactId, why: string): Condition {
  return (a) => (a.yes(id) ? PASS : fail(why));
}

export function requireNo(id: FactId, why: string): Condition {
  return (a) => (a.yes(id) ? fail(why) : PASS);
}

/** True when every condition passes; used where one benefit stands in for another (CTC vs. ODC). */
export function allPass(conditions: readonly Condition[], answers: AnswerReader): boolean {
  return conditions.every((condition) => condition(answers).outcome === 'pass');
}
