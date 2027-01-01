import { OTHER_REQUIREMENTS } from '../benefits/otherRequirements';
import type { BenefitVerdict, Verdict } from '../benefits/verdicts';
import type { PathStep } from '../interview/walk';
import { h } from './dom';
import type { ScreenTools } from './screenTools';

type TextTools = Pick<ScreenTools, 'fill'>;

/** The explanation shown when a NO or MAYBE benefit is opened, and the pieces shared with the path summary. */

/** How each verdict is written on the badge. */
export const VERDICT_WORD: Record<Verdict, string> = { yes: 'YES', no: 'NO', maybe: 'MAYBE' };

/**
 * Builds the drop-down text for one benefit: why it isn't a plain YES, how the chart got there, and what else to check.
 * @param verdict - The benefit and its reasons.
 * @param path - The decision boxes the walk passed through.
 * @param tools - Fills text placeholders.
 * @returns The explanation.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function benefitExplanation(verdict: BenefitVerdict, path: readonly PathStep[], tools: TextTools): HTMLElement {
  const sections = [
    section('Why', verdict.reasons, tools, 'why'),
    section('How the chart got here', pathReasons(path), tools, 'path'),
    section('Other things that can still rule this out', OTHER_REQUIREMENTS[verdict.benefit], tools, 'other'),
  ];
  return h('div', { class: 'benefit-explanation' }, ...sections);
}

/**
 * Collects the reasons recorded along the path, for the explanations and the printout.
 * @param path - The decision boxes the walk passed through.
 * @returns Each reason, in path order.
 */
export function pathReasons(path: readonly PathStep[]): string[] {
  return path.flatMap((step) => (step.because ? [step.because] : []));
}

/**
 * Builds a titled bullet list.
 * @param title - The heading.
 * @param lines - The bullets, which may use text placeholders.
 * @param tools - Fills the placeholders.
 * @param kind - An extra CSS class, so print styles can pick sections out.
 * @returns The section, or null when there are no lines.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function section(title: string, lines: readonly string[], tools: TextTools, kind = ''): HTMLElement | null {
  if (!lines.length) return null;
  return h('section', { class: `detail-section ${kind}` }, h('h3', { text: title }),
    h('ul', {}, ...lines.map((line) => h('li', { text: tools.fill(line) }))));
}
