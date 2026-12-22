import type { AskWalk, DoneWalk } from './walk';

/** The screen the interview is on. Each state carries only what its screen needs. */

/** The first screen: tax year and names. */
export class StartState {
  readonly kind = 'start';
}

/** One question on screen. previousAnswer is set when the question is asked again after Back or a change. */
export class QuestionState {
  readonly kind = 'question';
  constructor(readonly walk: AskWalk, readonly previousAnswer: string | undefined) {}
}

/** The finished result for one dependent. */
export class ResultState {
  readonly kind = 'result';
  constructor(readonly walk: DoneWalk) {}
}

/** Any of the three screens. */
export type InterviewState = StartState | QuestionState | ResultState;
