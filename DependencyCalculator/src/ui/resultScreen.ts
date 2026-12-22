import { SPOUSE_CHECK } from '../chart/chart1';
import { benefitLabel } from '../benefits/benefit';
import { resultTable } from '../benefits/verdicts';
import type { BenefitVerdict } from '../benefits/verdicts';
import type { ResultState } from '../interview/interviewStates';
import type { PathStep } from '../interview/walk';
import { button, h } from './dom';
import { benefitExplanation, pathReasons, section, VERDICT_WORD } from './benefitDetails';
import type { ScreenTools } from './screenTools';

/** The results screen: the 11 benefits, their explanations, the chart path, and the buttons to print or go on. */

/** The warning under the benefits list. */
const CAUTION =
  'Even when the dependent qualifies, other rules can keep the taxpayer from getting a benefit. ' +
  'Check the other requirements for each benefit. This is not tax advice.';

/**
 * Builds the finished result: the 11 benefits, why any is not a YES, and the buttons to print or go on.
 * @param state - The finished walk.
 * @param tools - Fills text and runs the actions.
 * @returns The screen.
 * @throws {ChartError} When the result box has no table.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function resultScreen(state: ResultState, tools: ScreenTools): HTMLElement {
  const walk = state.walk;
  return h('section', { class: 'screen result' },
    h('p', { class: 'context', text: `Result · ${walk.resultLabel}` }),
    h('h2', { text: tools.fill(resultTable(walk.resultId).headline), attrs: { tabindex: '-1' } }),
    benefitTable(walk.verdicts, walk.path, tools),
    h('p', { class: 'caution', text: CAUTION }),
    pathSummary(walk.path, tools),
    h('nav', { class: 'screen-nav' },
      button('Print', tools.actions.print, 'button primary'),
      button('Check another dependent', tools.actions.nextDependent),
      button('Back', tools.actions.back),
      button('Start over', tools.actions.startOver)));
}

/**
 * Builds the benefits list with its "Show all explanations" button.
 * @param verdicts - The 11 verdicts.
 * @param path - The decision boxes the walk passed through.
 * @param tools - Fills text placeholders.
 * @returns The list.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
function benefitTable(verdicts: readonly BenefitVerdict[], path: readonly PathStep[], tools: ScreenTools): HTMLElement {
  const rows = verdicts.map((verdict) =>
    verdict.verdict === 'yes' ? yesRow(verdict) : explainedRow(verdict, path, tools));
  const toggle = button('Show all explanations', () => toggleAll(list, toggle), 'button small screen-only');
  const list = h('div', { class: 'benefit-list' }, ...rows);
  return h('div', { class: 'benefits' },
    h('div', { class: 'benefits-top screen-only' }, h('p', { class: 'hint', text: 'Press a NO or MAYBE to see why.' }), toggle),
    list);
}

/**
 * Builds a plain row for a YES benefit, which needs no explanation.
 * @param verdict - The benefit.
 * @returns The row.
 */
function yesRow(verdict: BenefitVerdict): HTMLElement {
  return h('div', { class: 'benefit-row yes' }, benefitName(verdict), badge(verdict));
}

/**
 * Builds a row for a NO or MAYBE that opens like a drop-down to show its whole explanation.
 * @param verdict - The benefit and its reasons.
 * @param path - The decision boxes the walk passed through.
 * @param tools - Fills text placeholders.
 * @returns The row.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
function explainedRow(verdict: BenefitVerdict, path: readonly PathStep[], tools: ScreenTools): HTMLElement {
  return h('details', { class: `benefit-row ${verdict.verdict}` },
    h('summary', {}, benefitName(verdict), badge(verdict)),
    benefitExplanation(verdict, path, tools));
}

/**
 * Builds a benefit's name.
 * @param verdict - The benefit.
 * @returns The name element.
 */
function benefitName(verdict: BenefitVerdict): HTMLElement {
  return h('span', { class: 'benefit-name', text: benefitLabel(verdict.benefit) });
}

/**
 * Builds the YES / NO / MAYBE badge.
 * @param verdict - The benefit's verdict.
 * @returns The badge.
 */
function badge(verdict: BenefitVerdict): HTMLElement {
  return h('span', { class: `badge ${verdict.verdict}`, text: VERDICT_WORD[verdict.verdict] });
}

/**
 * Opens every explanation, or closes them all when they are already open, and relabels the button.
 * @param list - The benefits list.
 * @param toggle - The button to relabel.
 */
function toggleAll(list: HTMLElement, toggle: HTMLButtonElement): void {
  const rows = [...list.querySelectorAll('details')];
  const open = rows.some((row) => !row.open);
  rows.forEach((row) => (row.open = open));
  toggle.textContent = open ? 'Hide all explanations' : 'Show all explanations';
}

/**
 * Builds "How the chart got here": the reasons along the path and every box visited, for the volunteer to check
 * against the paper chart. Only the reasons print.
 * @param path - The decision boxes the walk passed through.
 * @param tools - Fills text placeholders.
 * @returns The summary.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
function pathSummary(path: readonly PathStep[], tools: ScreenTools): HTMLElement {
  const boxes = path.filter((step) => step.boxId !== SPOUSE_CHECK).map((step) => `${step.label.replace(' · ', ' ')}: ${step.answer ? 'Yes' : 'No'}`);
  const reasons = section('How the chart got here', pathReasons(path), tools);
  const list = h('details', { class: 'path screen-only' },
    h('summary', { text: 'How the chart got here' }),
    reasons ? reasons : h('p', { text: 'Every test along the way was met.' }),
    h('p', { class: 'hint', text: 'Boxes visited: ' + boxes.join(' → ') }));
  return h('div', {}, list, reasons ? h('div', { class: 'print-only' }, reasons) : null);
}
