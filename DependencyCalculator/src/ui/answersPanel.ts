import type { FactId } from '../model/factCatalog';
import type { AnswerList } from '../interview/walk';
import { factDefinition } from '../model/factCatalog';
import { h } from './dom';
import { answerLabel, type ScreenTools } from './screenTools';

const NO_ANSWERS: AnswerList = { listed: [], used: [], inferred: new Map() };

/**
 * The "Your answers" list beside every question. Pressing an answer asks that question again; answers
 * worked out from earlier ones carry an asterisk and change only when those earlier answers do.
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
  const note = inferred.size ? h('p', { class: 'hint inferred-note', text: '* Worked out from your other answers, so not asked.' }) : null;
  return h('div', { class: 'answers' }, h('h2', { text: 'Your answers' }),
    items.length ? h('p', { class: 'hint screen-only', text: 'Press an answer to change it.' }) : null, body, note);
}

function answerItem(fact: FactId, value: string, tools: ScreenTools): HTMLElement {
  const change = h('button', { class: 'answer-change', attrs: { type: 'button', title: 'Change this answer' }, onClick: () => tools.actions.change(fact) },
    h('span', { class: 'answer-label', text: factDefinition(fact).summary }),
    h('span', { class: 'answer-value', text: answerLabel(fact, value, tools) }));
  return h('li', {}, change);
}

function inferredItem(fact: FactId, value: string, tools: ScreenTools): HTMLElement {
  return h('li', {}, h('div', { class: 'answer-change answer-inferred', attrs: { title: 'Worked out from your other answers' } },
    h('span', { class: 'answer-label', text: factDefinition(fact).summary }),
    h('span', { class: 'answer-value', text: answerLabel(fact, value, tools) + ' *' })));
}
