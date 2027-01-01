import { judgeBenefits } from '../benefits/verdicts';
import type { ChartBox } from '../chart/box';
import { Chart, ChartError, QUALIFYING_CHART } from '../chart/chart';
import { AnswerReader, NeedsAnswer, type AnswerSource } from '../model/answers';
import type { FactId } from '../model/factCatalog';
import { nextTaxpayerQuestion, taxpayerFactsUsed } from './taxpayerSteps';
import type { AnswerList, PathStep, QuestionContext, Walk } from './walk';

const MAX_BOXES = 200;
const ABOUT_TAXPAYER: QuestionContext = { section: 'taxpayer', label: 'About the taxpayer' };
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

  /**
   * Works out the next step from the answers given so far.
   * @param answers - Every answer given so far.
   * @returns The next question to ask, or the finished result with all 11 benefits.
   * @throws {ChartError} When the chart tables are broken (a programming mistake).
   */
  walk(answers: AnswerSource): Walk {
    const taxpayerFact = nextTaxpayerQuestion(answers);
    if (taxpayerFact) return { kind: 'ask', fact: taxpayerFact, context: ABOUT_TAXPAYER, path: [], answers: askedOnly(taxpayerFactsUsed(answers)) };
    const reader = new AnswerReader(answers);
    const path: PathStep[] = [];
    const stop = this.followChart(reader, path);
    const used = () => answerList(taxpayerFactsUsed(answers), reader);
    if (stop.kind === 'ask') {
      return { kind: 'ask', fact: stop.fact, context: { section: 'chart', label: stop.box.label }, path, answers: used() };
    }
    const verdicts = tryRead(() => judgeBenefits(stop.box.id, stop.box.label, reader));
    if (verdicts instanceof NeedsAnswer) return { kind: 'ask', fact: verdicts.factId, context: FOLLOW_UP, path, answers: used() };
    return { kind: 'done', resultId: stop.box.id, resultLabel: stop.box.label, verdicts, path, answers: used() };
  }

  /**
   * Follows the arrows from Chart 1, box 1, recording each decision, until a result or a missing answer.
   * @param reader - Reads the answers and notes which ones were used.
   * @param path - Receives each decision box passed through, in order.
   * @returns The result box reached, or the box and question that need an answer.
   * @throws {ChartError} When an arrow points at a missing box, or the arrows loop.
   */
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

/**
 * Runs a read that may need an unanswered fact, returning the NeedsAnswer signal instead of throwing it.
 * @param read - The code that reads answers.
 * @returns What the read returned, or the NeedsAnswer signal.
 * @throws Any real error the read throws; only NeedsAnswer is caught.
 */
function tryRead<T>(read: () => T): T | NeedsAnswer {
  try {
    return read();
  } catch (signal) {
    if (signal instanceof NeedsAnswer) return signal;
    throw signal;
  }
}

/**
 * Joins two lists of facts, keeping the first list's order and leaving out repeats.
 * @param first - The facts to list first.
 * @param second - The facts to add after them.
 * @returns The joined list.
 */
function mergeUsed(first: readonly FactId[], second: readonly FactId[]): FactId[] {
  return [...first, ...second.filter((fact) => !first.includes(fact))];
}

/**
 * Builds the answer list for a walk: the taxpayer facts, then the facts the chart and benefits read,
 * asked or worked out.
 * @param taxpayerFacts - The taxpayer questions answered, in order.
 * @param reader - The reader the walk used.
 * @returns The listed, asked and worked-out facts.
 */
function answerList(taxpayerFacts: readonly FactId[], reader: AnswerReader): AnswerList {
  return {
    listed: mergeUsed(taxpayerFacts, reader.listed()),
    used: mergeUsed(taxpayerFacts, reader.used()),
    inferred: reader.inferred(),
  };
}

/**
 * Builds an answer list with nothing worked out, for the taxpayer questions.
 * @param facts - The questions answered.
 * @returns The answer list.
 */
function askedOnly(facts: readonly FactId[]): AnswerList {
  return { listed: facts, used: facts, inferred: new Map() };
}
