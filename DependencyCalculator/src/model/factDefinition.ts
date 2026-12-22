import { NO, YES } from './choices';
import type { TermId } from './glossary';

/** One button the person can press to answer a question. */
export interface AnswerOption {
  readonly value: string;
  readonly label: string;
}

/** Taxpayer facts carry over to the next dependent; dependent facts are cleared. */
export type FactAbout = 'taxpayer' | 'dependent';

/** One fact the calculator may need, and the question that asks for it. */
export interface FactDefinition {
  readonly about: FactAbout;
  /** Short label for the "Your answers" list and the printout. */
  readonly summary: string;
  readonly prompt: string;
  readonly details?: readonly string[];
  readonly options: readonly AnswerOption[];
  readonly terms?: readonly TermId[];
  /** Shows the "work out the age from a birth date" helper under the options. */
  readonly birthDateHelper?: boolean;
}

/** What a question is: its answer buttons and text, and whether it is about the taxpayer or the dependent. */

/**
 * Makes the usual Yes / No pair of answer buttons.
 * @param yesLabel - The Yes button's label.
 * @param noLabel - The No button's label.
 * @returns The two options, Yes first.
 */
export function yesNo(yesLabel = 'Yes', noLabel = 'No'): readonly AnswerOption[] {
  return [
    { value: YES, label: yesLabel },
    { value: NO, label: noLabel },
  ];
}
