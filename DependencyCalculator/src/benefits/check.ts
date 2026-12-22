import type { AnswerReader } from '../model/answers';
import type { FactId } from '../model/factCatalog';

/** The building blocks of a benefit's conditions: the outcome of one test, and helpers that make tests. */

/** The outcome of one condition on a benefit; why is shown when it is not a pass. */
export type Check =
  | { readonly outcome: 'pass' }
  | { readonly outcome: 'fail' | 'maybe'; readonly why: string };

/**
 * One test a benefit must pass. Every condition has the same contract, so each one's own comment
 * gives only its purpose:
 * - input: the answer reader;
 * - output: a pass, or a fail or maybe with the reason to show;
 * - errors: throws NeedsAnswer when it needs an answer not given yet, so the walker asks it.
 */
export type Condition = (answers: AnswerReader) => Check;

/** The outcome of a condition that passed. */
export const PASS: Check = { outcome: 'pass' };

/**
 * Makes a failed outcome.
 * @param why - The reason to show, which may use text placeholders such as {dep}.
 * @returns The failed check.
 */
export function fail(why: string): Check {
  return { outcome: 'fail', why };
}

/**
 * Makes a "maybe" outcome, for a test the calculator can't settle.
 * @param why - What the volunteer needs to check.
 * @returns The maybe check.
 */
export function maybe(why: string): Check {
  return { outcome: 'maybe', why };
}

/**
 * Makes a condition that always fails, for a benefit the result box rules out with its own explanation.
 * @param why - The reason to show.
 * @returns The condition.
 */
export function never(why: string): Condition {
  return () => fail(why);
}

/**
 * Makes a condition that passes when a Yes/No question was answered Yes.
 * @param id - The question.
 * @param why - The reason to show when the answer is No.
 * @returns The condition.
 */
export function requireYes(id: FactId, why: string): Condition {
  return (a) => (a.yes(id) ? PASS : fail(why));
}

/**
 * Makes a condition that passes when a Yes/No question was answered No.
 * @param id - The question.
 * @param why - The reason to show when the answer is Yes.
 * @returns The condition.
 */
export function requireNo(id: FactId, why: string): Condition {
  return (a) => (a.yes(id) ? fail(why) : PASS);
}

/**
 * Checks whether every condition passes; used where one benefit stands in for another (CTC vs. ODC).
 * @param conditions - The conditions to run, in order.
 * @param answers - Reads the answers.
 * @returns True when all of them pass.
 * @throws {NeedsAnswer} When a condition needs an answer not given yet.
 */
export function allPass(conditions: readonly Condition[], answers: AnswerReader): boolean {
  return conditions.every((condition) => condition(answers).outcome === 'pass');
}
