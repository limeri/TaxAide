import { householdFact, type HouseholdFactId } from '../household/householdFacts';
import { HouseholdInterview } from '../household/householdInterview';
import { fillHouseholdText, type HouseholdDetails } from '../household/householdText';
import { answerButton } from './answersPanel';
import type { PageParts } from './app';
import type { DefinitionsView } from './definitions';
import { h } from './dom';
import { householdResultScreen } from './householdResultScreen';
import { householdStartScreen } from './householdStartScreen';
import type { Popup } from './popup';
import { questionView } from './questionScreen';

/** What the household screens borrow from the page. */
export interface HouseholdHost {
  readonly definitions: DefinitionsView;
  readonly popup: Popup;
  /** Wraps an action so that it goes through the error handler, then redraws. */
  run<A extends unknown[]>(action: (...args: A) => void): (...args: A) => void;
  print(): void;
}

/** What the person can do on the household screens. */
export interface HouseholdActions {
  begin(details: HouseholdDetails): void;
  answer(value: string): void;
  back(): void;
  change(fact: HouseholdFactId): void;
  startOver(): void;
  nextChild(): void;
  close(): void;
  print(): void;
}

/** Shows the parent, child and grandparent questions and results in place of the one-taxpayer calculator. */
export class HouseholdView {
  private readonly interview = new HouseholdInterview();
  private opened = false;

  constructor(private readonly host: HouseholdHost) {}

  get isOpen(): boolean {
    return this.opened;
  }

  /**
   * Opens a new household.
   * @param taxYear - The year chosen on the first screen.
   */
  open(taxYear: number): void {
    this.interview.startOver(taxYear);
    this.opened = true;
  }

  /**
   * Fills the placeholders in household text.
   * @param text - Text with placeholders.
   * @returns The filled-in text.
   * @throws {Error} When the tax year isn't supported.
   */
  fill(text: string): string {
    return fillHouseholdText(text, this.interview.details);
  }

  /**
   * Builds the current screen, answer list and case line.
   * @returns The page's parts.
   * @throws {Error} When a screen can't be drawn.
   */
  page(): PageParts {
    const { taxYear } = this.interview.details;
    return { screen: this.screen(), answers: this.answers(), caseLine: this.fill(`Tax year ${taxYear}  ·  {Parent}, {child} and {grandparent}`) };
  }

  /**
   * Builds the screen for the interview's state.
   * @returns The screen.
   * @throws {Error} When the tax year isn't supported.
   */
  private screen(): HTMLElement {
    const { state, details, hasAnswers } = this.interview;
    const fill = (text: string) => this.fill(text);
    const actions = this.actions();
    if (state.kind === 'start') return householdStartScreen(details, hasAnswers, actions);
    if (state.kind === 'result') return householdResultScreen(state.walk, { details, actions, fill, popup: this.host.popup });
    return questionView(householdFact(state.walk.fact), 'About the household', state.previousAnswer,
      { details, actions, fill, definitions: this.host.definitions });
  }

  /**
   * Builds the "Your answers" list; pressing an answer asks that question again.
   * @returns The panel.
   * @throws {Error} When the tax year isn't supported.
   */
  private answers(): HTMLElement {
    const { state } = this.interview;
    const facts = state.kind === 'start' ? [] : state.walk.used;
    const { change } = this.actions();
    const items = facts.map((fact) => answerButton(this.fill(householdFact(fact).summary), this.answerText(fact), () => change(fact)));
    return h('div', { class: 'answers' }, h('h2', { text: 'Your answers' }),
      h('p', { class: 'hint screen-only', text: items.length ? 'Press an answer to change it.' : 'Your answers will appear here.' }),
      h('ol', { class: 'answer-list' }, ...items));
  }

  /**
   * Finds the label of the answer given to a question.
   * @param fact - The question.
   * @returns The label on its button.
   * @throws {Error} When the tax year isn't supported.
   */
  private answerText(fact: HouseholdFactId): string {
    const value = this.interview.answerFor(fact) ?? '';
    return this.fill(householdFact(fact).options.find((option) => option.value === value)?.label ?? value);
  }

  /**
   * Builds the actions the household screens' buttons call.
   * @returns The actions, each run through the error handler.
   */
  private actions(): HouseholdActions {
    const { interview, host } = this;
    return {
      begin: host.run((details: HouseholdDetails) => interview.begin(details)),
      answer: host.run((value: string) => interview.answer(value)),
      back: host.run(() => interview.back()),
      change: host.run((fact: HouseholdFactId) => interview.change(fact)),
      startOver: host.run(() => interview.startOver()),
      nextChild: host.run(() => interview.nextChild()),
      close: host.run(() => { this.opened = false; }),
      print: () => host.print(),
    };
  }
}
