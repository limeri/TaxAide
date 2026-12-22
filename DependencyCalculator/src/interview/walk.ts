import type { BoxId } from '../chart/box';
import type { BenefitVerdict } from '../benefits/verdicts';
import type { FactId } from '../model/factCatalog';

/** What one walk through the charts found: the next question to ask, or the finished result. */

/** Which part of the interview a question belongs to, and the label shown above it. */
export interface QuestionContext {
  readonly section: 'taxpayer' | 'chart' | 'followUp';
  readonly label: string;
}

/** The facts behind the walk, in order: the ones asked, and the ones worked out from earlier answers. */
export interface AnswerList {
  readonly listed: readonly FactId[];
  readonly used: readonly FactId[];
  readonly inferred: ReadonlyMap<FactId, string>;
}

/** One decision box the walk passed through, and the reason given if its answer cost the taxpayer something. */
export interface PathStep {
  readonly boxId: BoxId;
  readonly label: string;
  readonly answer: boolean;
  readonly because?: string;
}

/** The walk stopped at a question that still needs an answer. */
export interface AskWalk {
  readonly kind: 'ask';
  readonly fact: FactId;
  readonly context: QuestionContext;
  readonly path: readonly PathStep[];
  readonly answers: AnswerList;
}

/** The walk reached a result box and every benefit was worked out. */
export interface DoneWalk {
  readonly kind: 'done';
  readonly resultId: BoxId;
  readonly resultLabel: string;
  readonly verdicts: readonly BenefitVerdict[];
  readonly path: readonly PathStep[];
  readonly answers: AnswerList;
}

/** Either kind of walk. */
export type Walk = AskWalk | DoneWalk;
