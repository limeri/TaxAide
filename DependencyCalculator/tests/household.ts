import type { BenefitId } from '../src/benefits/benefit';
import { HouseholdWalker } from '../src/household/householdWalker';
import type { HouseholdFactId } from '../src/household/householdFacts';
import { gets, type Choice, type HouseholdDone } from '../src/household/householdResult';

/** Test helpers that answer a household's questions and read the choices. */

/** A household's answers, by question. */
export type Household = Partial<Record<HouseholdFactId, string>>;

/**
 * Answers a household's questions until the choices are worked out.
 * @param answerTo - Gives the answer to each question.
 * @returns The finished result.
 * @throws {Error} When a question has no answer, or the questions never end.
 */
export function finish(answerTo: (fact: HouseholdFactId) => string | undefined): HouseholdDone {
  const walker = new HouseholdWalker();
  const answers = new Map<HouseholdFactId, string>();
  for (let guard = 0; guard < 100; guard++) {
    const walk = walker.walk(answers);
    if (walk.kind === 'done') return walk;
    const value = answerTo(walk.fact);
    if (value === undefined) throw new Error(`The family has no answer for "${walk.fact}".`);
    answers.set(walk.fact, value);
  }
  throw new Error('The household questions never ended.');
}

export const family = (answers: Household) => finish((fact) => answers[fact]);
export const choiceOf = (result: HouseholdDone, claimant: string) => result.choices.find((c) => c.claimant === claimant);

/**
 * Lists who gets a benefit for the child under one choice.
 * @param choice - The choice, or undefined when it was ruled out.
 * @param benefit - The benefit.
 * @returns The adults it is YES for.
 */
export function whoGets(choice: Choice | undefined, benefit: BenefitId): string[] {
  return (['parent', 'grandparent'] as const).filter((who) => choice && gets(choice[who].claim, benefit));
}
