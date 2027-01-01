import type { FactId } from '../model/factCatalog';
import type { AnswerList } from '../interview/walk';
import { factDefinition } from '../model/factCatalog';
import { h } from './dom';
import { answerLabel, type ScreenTools } from './screenTools';

/** The "Your answers" list beside every question and on the printout. */

/** The list before any question is answered. */
const NO_ANSWERS: AnswerList = { listed: [], used: [], inferred: new Map() };

/**
 * Builds the "Your answers" list. Pressing an answer asks that question again; answers worked out from
 * earlier ones carry an asterisk and change only when those earlier answers do.
 * @param list - The facts the walk used, asked and worked out; undefined on the start screen.
 * @param answerFor - Looks up the answer the person gave to a question.
 * @param tools - Fills placeholders and runs the change action.
 * @returns The panel.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function answersPanel(list: AnswerList | undefined, answerFor: (fact: FactId) => string | undefined, tools: ScreenTools): HTMLElement {
  const { listed, inferred } = list ?? NO_ANSWERS;
  const items = listed.flatMap((fact) => {
    const workedOut = inferred.get(fact);
    if (workedOut !== undefined) return [inferredItem(fact, workedOut, tools)];
    const value = answerFor(fact);
    return value === undefined ? [] : [answerItem(fact, value, tools)];
  });
  const body = items.length ? h('ol', { class: 'answer-list' }, ...items) : h('p', { class: 'hint', text: 'Your answers will appear here.' });
  const note = inferred.size
    ? h('p', { class: 'hint inferred-note', text: '* Worked out from your other answers, so not asked. Press one to answer it yourself.' })
    : null;
  return h('div', { class: 'answers' }, h('h2', { text: 'Your answers' }),
    items.length ? h('p', { class: 'hint screen-only', text: 'Press an answer to change it.' }) : null, body, note);
}

/**
 * Builds one asked answer, as a button that asks the question again.
 * @param fact - The question.
 * @param value - The answer given.
 * @param tools - Fills placeholders and runs the change action.
 * @returns The list item.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
function answerItem(fact: FactId, value: string, tools: ScreenTools): HTMLElement {
  return answerButton(factDefinition(fact).summary, answerLabel(fact, value, tools), () => tools.actions.change(fact));
}

/**
 * Builds one line of an answer list, as a button that asks the question again.
 * @param label - The question's short name.
 * @param value - The answer, as shown on its button.
 * @param onClick - Asks the question again.
 * @returns The list item.
 */
export function answerButton(label: string, value: string, onClick: () => void): HTMLElement {
  return h('li', {}, h('button', { class: 'answer-change', attrs: { type: 'button', title: 'Change this answer' }, onClick },
    h('span', { class: 'answer-label', text: label }), h('span', { class: 'answer-value', text: value })));
}

/**
 * Builds one worked-out answer, marked with an asterisk, as a button that asks the question so the person
 * can answer it themselves.
 * @param fact - The question.
 * @param value - The worked-out answer.
 * @param tools - Fills placeholders and runs the change action.
 * @returns The list item.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
function inferredItem(fact: FactId, value: string, tools: ScreenTools): HTMLElement {
  const answer = h('button', {
    class: 'answer-change answer-inferred',
    attrs: { type: 'button', title: 'Worked out from your other answers. Press to answer it yourself.' },
    onClick: () => tools.actions.change(fact),
  },
  h('span', { class: 'answer-label', text: factDefinition(fact).summary }),
  h('span', { class: 'answer-value', text: answerLabel(fact, value, tools) + ' *' }));
  return h('li', {}, answer);
}
