import type { AnswerReader } from '../model/answers';

/** The kinds of chart box and how each one decides where the walk goes next. */

/** A box's id: "chart.box", such as "1.16" for Chart 1, box 16. */
export type BoxId = string;

/** What a box decided: move to another box, or stop at a result. */
export type Step =
  | { readonly kind: 'go'; readonly to: BoxId; readonly answer?: boolean; readonly because?: string }
  | { readonly kind: 'finish'; readonly result: BoxId };

/** One box of a chart. Each kind of box decides its own next step (the State pattern). */
export interface ChartBox {
  readonly id: BoxId;
  /** How the box is named on screen, such as "Chart 1 · Box 16". */
  readonly label: string;
  /**
   * Decides where the walk goes from this box.
   * @param answers - Reads the answers the box's test needs.
   * @returns The next box to go to, or the result to stop at.
   * @throws {NeedsAnswer} When the box's test needs an answer not given yet.
   */
  step(answers: AnswerReader): Step;
  /** The boxes this one can lead to, for checking the chart is complete. */
  targets(): readonly BoxId[];
}

/** One arrow out of a decision box, with the reason to show if the person ends up worse off for it. */
export interface Branch {
  readonly to: BoxId;
  readonly because?: string;
}

/** A question box: its test reads the answers, and Yes or No picks the arrow to follow. */
export class DecisionBox implements ChartBox {
  constructor(
    readonly id: BoxId,
    readonly label: string,
    private readonly test: (answers: AnswerReader) => boolean,
    private readonly yes: Branch,
    private readonly no: Branch,
  ) {}

  /**
   * Runs the box's test and follows the Yes or No arrow.
   * @param answers - Reads the answers the test needs.
   * @returns A step to the chosen box, with the test's answer and the arrow's reason.
   * @throws {NeedsAnswer} When the test needs an answer not given yet.
   */
  step(answers: AnswerReader): Step {
    const passed = this.test(answers);
    const branch = passed ? this.yes : this.no;
    return { kind: 'go', to: branch.to, answer: passed, because: branch.because };
  }

  targets(): readonly BoxId[] {
    return [this.yes.to, this.no.to];
  }
}

/** A "Go to ..." box: it only points somewhere else, so the person never sees it. */
export class JumpBox implements ChartBox {
  constructor(readonly id: BoxId, readonly label: string, private readonly to: BoxId) {}

  /**
   * Follows the box's one arrow.
   * @returns A step to the box it points at.
   */
  step(): Step {
    return { kind: 'go', to: this.to };
  }

  targets(): readonly BoxId[] {
    return [this.to];
  }
}

/** A shaded box with no arrows out: the walk stops and its benefits are worked out. */
export class ResultBox implements ChartBox {
  constructor(readonly id: BoxId, readonly label: string) {}

  /**
   * Stops the walk here.
   * @returns A finish step naming this result box.
   */
  step(): Step {
    return { kind: 'finish', result: this.id };
  }

  targets(): readonly BoxId[] {
    return [];
  }
}
