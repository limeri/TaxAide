import type { CaseDetails } from '../model/caseDetails';
import { Answers } from '../model/answers';
import { YES } from '../model/choices';
import { factDefinition, type FactId } from '../model/factCatalog';
import { DEFAULT_TAX_YEAR } from '../model/taxYear';
import { QuestionState, ResultState, StartState, type InterviewState } from './interviewStates';
import { PathWalker } from './pathWalker';

const BLANK_DETAILS: CaseDetails = { taxYear: DEFAULT_TAX_YEAR, taxpayerName: '', dependentName: '' };

/** Runs one visit: holds the answers in memory only, and moves between the start, question and result states. */
export class Interview {
  private details: CaseDetails = BLANK_DETAILS;
  private readonly answers = new Answers();
  /** Facts the person answered, oldest first, so Back can undo the latest. */
  private history: FactId[] = [];
  /** Answers taken back by Back or a change, shown as the earlier choice when the question comes up again. */
  private readonly earlier = new Map<FactId, string>();
  private current: InterviewState = new StartState();

  constructor(private readonly walker = new PathWalker()) {}

  get state(): InterviewState {
    return this.current;
  }

  get caseDetails(): CaseDetails {
    return this.details;
  }

  /** Whether the taxpayer said they file jointly, so questions can say "you or your spouse". */
  get filingJointly(): boolean {
    return this.answers.valueOf('tpMarried') === YES && this.answers.valueOf('filingJointly') === YES;
  }

  answerFor(fact: FactId): string | undefined {
    return this.answers.valueOf(fact);
  }

  /** Leaves the start screen with the tax year and names, and goes to the next unanswered question. */
  begin(details: CaseDetails): void {
    this.details = details;
    this.advance();
  }

  answer(value: string): void {
    if (!(this.current instanceof QuestionState)) throw new Error('There is no question waiting for an answer. Press Start Over.');
    const fact = this.current.walk.fact;
    this.answers.set(fact, value);
    this.history = [...this.history.filter((f) => f !== fact), fact];
    this.advance();
  }

  /** Takes back the latest answer, or returns to the start screen when there is none. */
  back(): void {
    const last = this.history.pop();
    if (last) this.takeBack(last);
    if (last) this.advance();
    else this.current = new StartState();
  }

  /** Asks one earlier question again; later answers are kept and reused where they still apply. */
  change(fact: FactId): void {
    this.takeBack(fact);
    this.history = this.history.filter((f) => f !== fact);
    this.advance();
  }

  startOver(): void {
    this.answers.clear();
    this.earlier.clear();
    this.history = [];
    this.details = { ...BLANK_DETAILS, taxYear: this.details.taxYear };
    this.current = new StartState();
  }

  /** Keeps the taxpayer's answers and name, clears the dependent's, and returns to the start screen. */
  nextDependent(): void {
    this.answers.keepTaxpayerAnswers();
    this.earlier.clear();
    this.history = this.history.filter((f) => factDefinition(f).about === 'taxpayer');
    this.details = { ...this.details, dependentName: '' };
    this.current = new StartState();
  }

  private takeBack(fact: FactId): void {
    const value = this.answers.valueOf(fact);
    if (value !== undefined) this.earlier.set(fact, value);
    this.answers.remove(fact);
  }

  private advance(): void {
    const walk = this.walker.walk(this.answers);
    this.current = walk.kind === 'ask' ? new QuestionState(walk, this.earlier.get(walk.fact)) : new ResultState(walk);
  }
}
