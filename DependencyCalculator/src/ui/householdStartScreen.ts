import type { HouseholdDetails } from '../household/householdText';
import { button, h } from './dom';
import type { HouseholdActions } from './householdView';
import { labelled, textField, yearSelect } from './startScreen';

/**
 * Builds the household's first screen: the tax year and three names.
 * @param details - The values to start with.
 * @param nextChild - Whether the adults' answers are kept from an earlier child.
 * @param actions - Begins the questions, or goes back to the one-taxpayer calculator.
 * @returns The screen.
 */
export function householdStartScreen(details: HouseholdDetails, nextChild: boolean, actions: HouseholdActions): HTMLElement {
  const year = yearSelect(details.taxYear);
  const parent = textField('parent-name', 'Parent name', details.parentName);
  const child = textField('child-name', 'Child name', details.childName);
  const grandparent = textField('grandparent-name', 'Grandparent name', details.grandparentName);
  const form = h('form', { class: 'start-form' },
    labelled('tax-year', 'Tax year', year), parent.row, child.row, grandparent.row,
    h('p', { class: 'hint', text: 'Names are optional. They appear only on this page and the printout, and nothing is saved.' }),
    h('button', { class: 'button primary large', text: nextChild ? 'Start the next child' : 'Start', attrs: { type: 'submit' } }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    actions.begin({
      taxYear: Number(year.value), parentName: parent.input.value, childName: child.input.value, grandparentName: grandparent.input.value,
    });
  });
  return h('section', { class: 'screen' },
    h('h2', { text: nextChild ? 'Next child' : 'Parent, child and grandparent', attrs: { tabindex: '-1' } }),
    h('p', { text: nextChild
      ? 'The answers about the adults are kept. Enter the next child\'s name.'
      : 'The questions start with the parent, then the child, then the grandparent.' }),
    form, notCovered(),
    h('nav', { class: 'screen-nav' }, button('Check one taxpayer instead', actions.close)));
}

/**
 * Builds the note on households these questions don't cover.
 * @returns The note.
 */
function notCovered(): HTMLElement {
  return h('p', { class: 'hint', text:
    'Check one taxpayer at a time instead for a stepchild, foster child or child being adopted, when another relative in the home ' +
    'could claim the child, or when the parent supports the grandparent.' });
}
