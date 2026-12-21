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

/** The usual Yes / No pair, with optional longer labels. */
export function yesNo(yesLabel = 'Yes', noLabel = 'No'): readonly AnswerOption[] {
  return [
    { value: YES, label: yesLabel },
    { value: NO, label: noLabel },
  ];
}
