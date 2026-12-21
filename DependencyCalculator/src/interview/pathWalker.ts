import { judgeBenefits } from '../benefits/verdicts';
import type { ChartBox } from '../chart/box';
import { Chart, ChartError, QUALIFYING_CHART } from '../chart/chart';
import { AnswerReader, NeedsAnswer, type Answers } from '../model/answers';
import type { FactId } from '../model/factCatalog';
import { nextTaxpayerQuestion, taxpayerFactsUsed } from './taxpayerSteps';
import type { PathStep, QuestionContext, Walk } from './walk';

const MAX_BOXES = 200;
const ABOUT_YOU: QuestionContext = { section: 'taxpayer', label: 'About you' };
const FOLLOW_UP: QuestionContext = { section: 'followUp', label: 'A few more details' };

/** Where the chart walk ended: at a result box, or at a box that needs an answer. */
type ChartStop =
  | { readonly kind: 'result'; readonly box: ChartBox }
  | { readonly kind: 'ask'; readonly fact: FactId; readonly box: ChartBox };

/**
 * Works out what happens next from the answers alone: the next taxpayer question, the next chart question,
 * a follow-up question, or the finished result. It starts from the top every time, so changing any
 * earlier answer simply re-routes the walk.
 */
export class PathWalker {
  constructor(private readonly chart: Chart = QUALIFYING_CHART) {}

  walk(answers: Answers): Walk {
    const taxpayerFact = nextTaxpayerQuestion(answers);
    if (taxpayerFact) return { kind: 'ask', fact: taxpayerFact, context: ABOUT_YOU, path: [], used: taxpayerFactsUsed(answers) };
    const reader = new AnswerReader(answers);
    const path: PathStep[] = [];
    const stop = this.followChart(reader, path);
    const used = () => mergeUsed(taxpayerFactsUsed(answers), reader.used());
    if (stop.kind === 'ask') {
      return { kind: 'ask', fact: stop.fact, context: { section: 'chart', label: stop.box.label }, path, used: used() };
    }
    const verdicts = tryRead(() => judgeBenefits(stop.box.id, stop.box.label, reader));
    if (verdicts instanceof NeedsAnswer) return { kind: 'ask', fact: verdicts.factId, context: FOLLOW_UP, path, used: used() };
    return { kind: 'done', resultId: stop.box.id, resultLabel: stop.box.label, verdicts, path, used: used() };
  }

  /** Follows the arrows from Chart 1, box 1, recording each decision, until a result or a missing answer. */
  private followChart(reader: AnswerReader, path: PathStep[]): ChartStop {
    let box = this.chart.box(Chart.START);
    for (let count = 0; count < MAX_BOXES; count++) {
      const step = tryRead(() => box.step(reader));
      if (step instanceof NeedsAnswer) return { kind: 'ask', fact: step.factId, box };
      if (step.kind === 'finish') return { kind: 'result', box };
      if (step.answer !== undefined) path.push({ boxId: box.id, label: box.label, answer: step.answer, because: step.because });
      box = this.chart.box(step.to);
    }
    throw new ChartError(`The chart walk passed ${MAX_BOXES} boxes without reaching a result; the arrows must loop.`);
  }
}

/** Runs a read that may need an unanswered fact, returning the NeedsAnswer signal instead of throwing it. */
function tryRead<T>(read: () => T): T | NeedsAnswer {
  try {
    return read();
  } catch (signal) {
    if (signal instanceof NeedsAnswer) return signal;
    throw signal;
  }
}

function mergeUsed(first: readonly FactId[], second: readonly FactId[]): FactId[] {
  return [...first, ...second.filter((fact) => !first.includes(fact))];
}
