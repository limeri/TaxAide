import { SUPPORTED_TAX_YEARS } from '../model/taxYear';
import { h } from './dom';
import type { ScreenTools } from './screenTools';

/** The first screen: tax year and names. With taxpayer answers kept, it starts the next dependent. */
export function startScreen(tools: ScreenTools, nextDependent: boolean): HTMLElement {
  const year = yearSelect(tools.details.taxYear);
  const taxpayer = textField('taxpayer-name', 'Taxpayer / spouse name', tools.details.taxpayerName);
  const dependent = textField('dependent-name', 'Dependent name', tools.details.dependentName);
  const form = h('form', { class: 'start-form' },
    labelled('tax-year', 'Tax year', year), taxpayer.row, dependent.row,
    h('p', { class: 'hint', text: 'Names are optional. They appear only on this page and the printout, and nothing is saved.' }),
    h('button', { class: 'button primary large', text: nextDependent ? 'Start the next dependent' : 'Start', attrs: { type: 'submit' } }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    tools.actions.begin({ taxYear: Number(year.value), taxpayerName: taxpayer.input.value, dependentName: dependent.input.value });
  });
  const intro = nextDependent
    ? 'Your answers about yourself are kept. Enter the next dependent\'s name.'
    : 'Answer one question at a time to see which tax benefits the possible dependent can qualify you for.';
  return h('section', { class: 'screen' }, h('h2', { text: nextDependent ? 'Next dependent' : 'Getting started', attrs: { tabindex: '-1' } }),
    h('p', { text: intro }), form);
}

function yearSelect(selected: number): HTMLSelectElement {
  const select = h('select', { attrs: { id: 'tax-year' } });
  for (const year of SUPPORTED_TAX_YEARS) {
    const option = h('option', { text: String(year), attrs: { value: String(year) } });
    option.selected = year === selected;
    select.append(option);
  }
  return select;
}

function textField(id: string, label: string, value: string): { row: HTMLElement; input: HTMLInputElement } {
  const input = h('input', { attrs: { id, type: 'text', autocomplete: 'off' } });
  input.value = value;
  return { row: labelled(id, label, input), input };
}

function labelled(id: string, label: string, control: HTMLElement): HTMLElement {
  return h('div', { class: 'field' }, h('label', { text: label, attrs: { for: id } }), control);
}
