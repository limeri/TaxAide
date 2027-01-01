import { SUPPORTED_TAX_YEARS } from '../model/taxYear';
import { button, h } from './dom';
import type { ScreenTools } from './screenTools';

/**
 * Builds the first screen: tax year and names. With taxpayer answers kept, it starts the next dependent.
 * @param tools - The case details to fill in, and the begin action.
 * @param nextDependent - Whether taxpayer answers are kept from an earlier dependent.
 * @returns The screen.
 */
export function startScreen(tools: ScreenTools, nextDependent: boolean): HTMLElement {
  const year = yearSelect(tools.details.taxYear);
  const taxpayer = textField('taxpayer-name', 'Taxpayer name', tools.details.taxpayerName);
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
    ? 'The answers about the taxpayer are kept. Enter the next dependent\'s name.'
    : 'Answer one question at a time to see which tax benefits the possible dependent can qualify the taxpayer for.';
  return h('section', { class: 'screen' }, h('h2', { text: nextDependent ? 'Next dependent' : 'Getting started', attrs: { tabindex: '-1' } }),
    h('p', { text: intro }), form, nextDependent ? null : householdChoice(() => tools.actions.openHousehold(Number(year.value))));
}

/**
 * Builds the choice to check a parent, child and grandparent together.
 * @param open - Switches to the household questions.
 * @returns The choice.
 */
function householdChoice(open: () => void): HTMLElement {
  return h('div', { class: 'household-choice' },
    h('h3', { text: 'Does a grandparent live with the parent and child?' }),
    h('p', { text: 'Answer one set of questions about all three, and compare what each adult gets if they claim the child.' }),
    button('Parent, child and grandparent', open));
}

/**
 * Builds the tax year drop-down.
 * @param selected - The year to show as chosen.
 * @returns The drop-down.
 */
export function yearSelect(selected: number): HTMLSelectElement {
  const select = h('select', { attrs: { id: 'tax-year' } });
  for (const year of SUPPORTED_TAX_YEARS) {
    const option = h('option', { text: String(year), attrs: { value: String(year) } });
    option.selected = year === selected;
    select.append(option);
  }
  return select;
}

/**
 * Builds a labelled text box.
 * @param id - The text box's id.
 * @param label - Its label.
 * @param value - Its starting text.
 * @returns The labelled row, and the text box itself to read later.
 */
export function textField(id: string, label: string, value: string): { row: HTMLElement; input: HTMLInputElement } {
  const input = h('input', { attrs: { id, type: 'text', autocomplete: 'off' } });
  input.value = value;
  return { row: labelled(id, label, input), input };
}

/**
 * Puts a label above a control.
 * @param id - The control's id, for the label.
 * @param label - The label's text.
 * @param control - The control.
 * @returns The row holding both.
 */
export function labelled(id: string, label: string, control: HTMLElement): HTMLElement {
  return h('div', { class: 'field' }, h('label', { text: label, attrs: { for: id } }), control);
}
