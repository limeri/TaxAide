import type { CaseDetails } from '../model/caseDetails';
import { factDefinition, type FactId } from '../model/factCatalog';
import type { DefinitionsView } from './definitions';
import type { Popup } from './popup';

/** What the person can do; the app runs each one through the error handler and redraws. */
export interface InterviewActions {
  begin(details: CaseDetails): void;
  answer(value: string): void;
  back(): void;
  change(fact: FactId): void;
  startOver(): void;
  nextDependent(): void;
  /** Switches to the questions about a parent, child and grandparent. */
  openHousehold(taxYear: number): void;
  print(): void;
}

/** Everything a screen needs besides its own state. */
export interface ScreenTools {
  readonly details: CaseDetails;
  readonly actions: InterviewActions;
  readonly definitions: DefinitionsView;
  readonly popup: Popup;
  /**
   * Fills {dep}, {year} and the other placeholders.
   * @param text - Text with placeholders.
   * @returns The filled-in text.
   * @throws {Error} When the tax year isn't supported (the start screen offers only supported years).
   */
  fill(text: string): string;
}

/**
 * Finds the button label for an answer, as shown in the "Your answers" list and the printout.
 * @param fact - The question.
 * @param value - The answer's value.
 * @param tools - Fills placeholders in the label.
 * @returns The label, or the raw value if no option matches.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function answerLabel(fact: FactId, value: string, tools: ScreenTools): string {
  const option = factDefinition(fact).options.find((o) => o.value === value);
  return tools.fill(option?.label ?? value);
}
