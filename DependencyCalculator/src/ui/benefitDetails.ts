import { benefitLabel } from '../benefits/benefit';
import { OTHER_REQUIREMENTS } from '../benefits/otherRequirements';
import type { BenefitVerdict, Verdict } from '../benefits/verdicts';
import type { PathStep } from '../interview/walk';
import { h } from './dom';
import type { ScreenTools } from './screenTools';

export const VERDICT_WORD: Record<Verdict, string> = { yes: 'YES', no: 'NO', maybe: 'MAYBE' };

/** The pop-up for one benefit: why it isn't a plain YES, how the chart got there, and what else to check. */
export function showBenefitDetails(verdict: BenefitVerdict, path: readonly PathStep[], tools: ScreenTools): void {
  const why = verdict.reasons.length ? verdict.reasons : ['Based on your answers, this benefit is available.'];
  const sections = [
    section('Why', why, tools),
    verdict.verdict === 'yes' ? null : section('How the chart got here', pathReasons(path), tools),
    section('Other things that can still rule this out', OTHER_REQUIREMENTS[verdict.benefit], tools),
  ].filter((node): node is HTMLElement => node !== null);
  tools.popup.show(`${benefitLabel(verdict.benefit)}: ${VERDICT_WORD[verdict.verdict]}`, ...sections);
}

/** The reasons recorded along the path, for the explanation and the printout. */
export function pathReasons(path: readonly PathStep[]): string[] {
  return path.flatMap((step) => (step.because ? [step.because] : []));
}

export function section(title: string, lines: readonly string[], tools: ScreenTools): HTMLElement | null {
  if (!lines.length) return null;
  return h('section', { class: 'detail-section' }, h('h3', { text: title }),
    h('ul', {}, ...lines.map((line) => h('li', { text: tools.fill(line) }))));
}
