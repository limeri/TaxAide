import { benefitLabel } from '../benefits/benefit';
import { resultTable } from '../benefits/verdicts';
import type { BenefitVerdict } from '../benefits/verdicts';
import type { ResultState } from '../interview/interviewStates';
import type { PathStep } from '../interview/walk';
import { button, h } from './dom';
import { pathReasons, section, showBenefitDetails, VERDICT_WORD } from './benefitDetails';
import type { ScreenTools } from './screenTools';

const CAUTION =
  'Even when the dependent qualifies, other rules can keep the taxpayer from getting a benefit. ' +
  'Check the other requirements for each benefit. This is not tax advice.';

/** The finished result: the 11 benefits, why any is not a YES, and the buttons to print or go on. */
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

function benefitTable(verdicts: readonly BenefitVerdict[], path: readonly PathStep[], tools: ScreenTools): HTMLElement {
  const rows = verdicts.flatMap((verdict) => [benefitRow(verdict, path, tools), reasonRow(verdict, tools)]);
  return h('table', { class: 'benefits' },
    h('caption', { class: 'screen-only', text: 'Press a result for more information.' }),
    h('tbody', {}, ...rows.filter((row): row is HTMLTableRowElement => row !== null)));
}

function benefitRow(verdict: BenefitVerdict, path: readonly PathStep[], tools: ScreenTools): HTMLTableRowElement {
  const badge = button(VERDICT_WORD[verdict.verdict], () => showBenefitDetails(verdict, path, tools), `badge ${verdict.verdict}`);
  badge.setAttribute('aria-label', `${benefitLabel(verdict.benefit)}: ${VERDICT_WORD[verdict.verdict]}. More information`);
  return h('tr', { class: `benefit ${verdict.verdict}` }, h('th', { text: benefitLabel(verdict.benefit), attrs: { scope: 'row' } }), h('td', {}, badge));
}

/** The printout shows each reason in full, since a pop-up can't be printed. */
function reasonRow(verdict: BenefitVerdict, tools: ScreenTools): HTMLTableRowElement | null {
  if (verdict.verdict === 'yes') return null;
  const text = verdict.reasons.map((reason) => tools.fill(reason)).join(' ');
  return h('tr', { class: 'reason print-only' }, h('td', { text, attrs: { colspan: '2' } }));
}

/** The decisions that led here, for the volunteer to check against the paper chart. */
function pathSummary(path: readonly PathStep[], tools: ScreenTools): HTMLElement {
  const boxes = path.map((step) => `${step.label.replace(' · ', ' ')}: ${step.answer ? 'Yes' : 'No'}`);
  const reasons = section('How the chart got here', pathReasons(path), tools);
  const list = h('details', { class: 'path screen-only' },
    h('summary', { text: 'How the chart got here' }),
    reasons ? reasons : h('p', { text: 'Every test along the way was met.' }),
    h('p', { class: 'hint', text: 'Boxes visited: ' + boxes.join(' → ') }));
  return h('div', {}, list, reasons ? h('div', { class: 'print-only' }, reasons) : null);
}
