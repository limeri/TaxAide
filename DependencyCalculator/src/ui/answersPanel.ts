import { factDefinition, type FactId } from '../model/factCatalog';
import { h } from './dom';
import { answerLabel, type ScreenTools } from './screenTools';

/** The "Your answers" list beside every question; pressing an answer asks that question again. */
export function answersPanel(used: readonly FactId[], answerFor: (fact: FactId) => string | undefined, tools: ScreenTools): HTMLElement {
  const items = used.flatMap((fact) => {
    const value = answerFor(fact);
    return value === undefined ? [] : [answerItem(fact, value, tools)];
  });
  const body = items.length ? h('ol', { class: 'answer-list' }, ...items) : h('p', { class: 'hint', text: 'Your answers will appear here.' });
  return h('div', { class: 'answers' }, h('h2', { text: 'Your answers' }),
    items.length ? h('p', { class: 'hint screen-only', text: 'Press an answer to change it.' }) : null, body);
}

function answerItem(fact: FactId, value: string, tools: ScreenTools): HTMLElement {
  const change = h('button', { class: 'answer-change', attrs: { type: 'button', title: 'Change this answer' }, onClick: () => tools.actions.change(fact) },
    h('span', { class: 'answer-label', text: factDefinition(fact).summary }),
    h('span', { class: 'answer-value', text: answerLabel(fact, value, tools) }));
  return h('li', {}, change);
}
