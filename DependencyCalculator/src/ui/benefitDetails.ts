import { OTHER_REQUIREMENTS } from '../benefits/otherRequirements';
import type { BenefitVerdict, Verdict } from '../benefits/verdicts';
import type { PathStep } from '../interview/walk';
import { h } from './dom';
import type { ScreenTools } from './screenTools';

export const VERDICT_WORD: Record<Verdict, string> = { yes: 'YES', no: 'NO', maybe: 'MAYBE' };

/** The drop-down text for one benefit: why it isn't a plain YES, how the chart got there, and what else to check. */
export function benefitExplanation(verdict: BenefitVerdict, path: readonly PathStep[], tools: ScreenTools): HTMLElement {
  const sections = [
    section('Why', verdict.reasons, tools, 'why'),
    section('How the chart got here', pathReasons(path), tools, 'path'),
    section('Other things that can still rule this out', OTHER_REQUIREMENTS[verdict.benefit], tools, 'other'),
  ];
  return h('div', { class: 'benefit-explanation' }, ...sections);
}

/** The reasons recorded along the path, for the explanations and the printout. */
export function pathReasons(path: readonly PathStep[]): string[] {
  return path.flatMap((step) => (step.because ? [step.because] : []));
}

export function section(title: string, lines: readonly string[], tools: ScreenTools, kind = ''): HTMLElement | null {
  if (!lines.length) return null;
  return h('section', { class: `detail-section ${kind}` }, h('h3', { text: title }),
    h('ul', {}, ...lines.map((line) => h('li', { text: tools.fill(line) }))));
}
