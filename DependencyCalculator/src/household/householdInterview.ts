import { DEFAULT_TAX_YEAR } from '../model/taxYear';
import { householdFact, type HouseholdFactId } from './householdFacts';
import type { HouseholdAsk, HouseholdDone } from './householdResult';
import type { HouseholdDetails } from './householdText';
import { HouseholdWalker } from './householdWalker';

const BLANK: HouseholdDetails = { taxYear: DEFAULT_TAX_YEAR, parentName: '', childName: '', grandparentName: '' };

/** The screen the household interview is on; a question carries the earlier answer when it is asked again. */
export type HouseholdState =
  | { readonly kind: 'start' }
  | { readonly kind: 'question'; readonly walk: HouseholdAsk; readonly previousAnswer: string | undefined }
  | { readonly kind: 'result'; readonly walk: HouseholdDone };

/** Runs one visit for a household: holds the answers in memory only, and moves between its screens. */
export class HouseholdInterview {
  private names = BLANK;
  private readonly answers = new Map<HouseholdFactId, string>();
  /** Facts answered, oldest first, so Back can undo the latest. */
  private history: HouseholdFactId[] = [];
  /** Answers taken back, shown as the earlier choice when the question comes up again. */
  private readonly earlier = new Map<HouseholdFactId, string>();
  private current: HouseholdState = { kind: 'start' };

  constructor(private readonly walker = new HouseholdWalker()) {}

  get state(): HouseholdState {
    return this.current;
  }

  get details(): HouseholdDetails {
    return this.names;
  }

  /** Whether the adults' answers are kept from an earlier child. */
  get hasAnswers(): boolean {
    return this.answers.size > 0;
  }

  answerFor(fact: HouseholdFactId): string | undefined {
    return this.answers.get(fact);
  }

  /**
   * Leaves the start screen with the tax year and names, and goes to the next unanswered question.
   * @param details - The tax year and names.
   * @throws {Error} When the charts or translations are broken (a programming mistake).
   */
  begin(details: HouseholdDetails): void {
    this.names = details;
    this.advance();
  }

  /**
   * Records the answer to the question on screen and moves on.
   * @param value - The chosen option's value.
   * @throws {Error} When no question is waiting, or the charts or translations are broken.
   */
  answer(value: string): void {
    if (this.current.kind !== 'question') throw new Error('There is no question waiting for an answer. Press Start Over.');
    const fact = this.current.walk.fact;
    this.answers.set(fact, value);
    this.history = [...this.history.filter((f) => f !== fact), fact];
    this.advance();
  }

  /**
   * Takes back the latest answer, or returns to the start screen when there is none.
   * @throws {Error} When the charts or translations are broken (a programming mistake).
   */
  back(): void {
    const last = this.history.at(-1);
    if (last) this.change(last);
    else this.current = { kind: 'start' };
  }

  /**
   * Asks one earlier question again; later answers are kept and reused where they still apply.
   * @param fact - The question to ask again.
   * @throws {Error} When the charts or translations are broken (a programming mistake).
   */
  change(fact: HouseholdFactId): void {
    const value = this.answers.get(fact);
    if (value !== undefined) this.earlier.set(fact, value);
    this.answers.delete(fact);
    this.history = this.history.filter((f) => f !== fact);
    this.advance();
  }

  /**
   * Clears every answer and name, and returns to the start screen.
   * @param taxYear - The tax year to keep.
   */
  startOver(taxYear = this.names.taxYear): void {
    this.forget(() => true);
    this.names = { ...BLANK, taxYear };
  }

  /** Keeps the adults' answers and names, clears the child's, and returns to the start screen. */
  nextChild(): void {
    this.forget((fact) => householdFact(fact).about === 'dependent');
    this.names = { ...this.names, childName: '' };
  }

  /**
   * Clears some answers and returns to the start screen.
   * @param which - Picks the facts to clear.
   */
  private forget(which: (fact: HouseholdFactId) => boolean): void {
    for (const fact of [...this.answers.keys()]) if (which(fact)) this.answers.delete(fact);
    this.history = this.history.filter((fact) => !which(fact));
    this.earlier.clear();
    this.current = { kind: 'start' };
  }

  /**
   * Works out the next question or the result from the current answers.
   * @throws {Error} When the charts or translations are broken (a programming mistake).
   */
  private advance(): void {
    const walk = this.walker.walk(this.answers);
    this.current = walk.kind === 'ask' ? { kind: 'question', walk, previousAnswer: this.earlier.get(walk.fact) } : { kind: 'result', walk };
  }
}
