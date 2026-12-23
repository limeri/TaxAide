import { Interview } from '../src/interview/interview';
import { QuestionState, ResultState } from '../src/interview/interviewStates';
import type { FactId } from '../src/model/factCatalog';
import type { BenefitId } from '../src/benefits/benefit';
import type { Verdict } from '../src/benefits/verdicts';

/** Test helpers that run the whole interview from a script of answers. */

/**
 * Answers every question from a script, and fails loudly if asked something the script doesn't cover.
 * Answers the script has but the interview never asks are ignored.
 * @param script - The answer to give for each question.
 * @param taxYear - The tax year to start with.
 * @returns The result state the interview finishes in.
 * @throws {Error} When the script has no answer for a question asked, or the interview never finishes.
 */
export function runScenario(script: Partial<Record<FactId, string>>, taxYear = 2026): ResultState {
  const interview = new Interview();
  interview.begin({ taxYear, taxpayerName: 'Pat', dependentName: 'Sam' });
  return finishScenario(interview, script);
}

/**
 * Answers an interview's questions from a script until it reaches a result.
 * @param interview - An interview on a question or the result.
 * @param script - The answer to give for each question.
 * @returns The result state the interview finishes in.
 * @throws {Error} When the script has no answer for a question asked, or the interview never finishes.
 */
export function finishScenario(interview: Interview, script: Partial<Record<FactId, string>>): ResultState {
  for (let guard = 0; guard < 100; guard++) {
    const state = interview.state;
    if (state instanceof ResultState) return state;
    if (!(state instanceof QuestionState)) throw new Error(`Unexpected state ${state.kind}`);
    const value = script[state.walk.fact];
    if (value === undefined) throw new Error(`The scenario has no answer for "${state.walk.fact}" (${state.walk.context.label}).`);
    interview.answer(value);
  }
  throw new Error('The scenario never reached a result.');
}

/**
 * Turns a result into a simple benefit-to-verdict map, for comparing with expect().toEqual().
 * @param result - The finished result.
 * @returns Each benefit's verdict.
 */
export function verdictsOf(result: ResultState): Record<BenefitId, Verdict> {
  return Object.fromEntries(result.walk.verdicts.map((v) => [v.benefit, v.verdict])) as Record<BenefitId, Verdict>;
}
