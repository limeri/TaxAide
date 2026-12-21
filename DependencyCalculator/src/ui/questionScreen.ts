import type { QuestionState } from '../interview/interviewStates';
import { ageBandFromBirthDate } from '../model/ages';
import { factDefinition } from '../model/factCatalog';
import type { AnswerOption, FactDefinition } from '../model/factDefinition';
import { button, h } from './dom';
import type { ScreenTools } from './screenTools';

/** One question: the prompt, any notes, one button per answer, and the definitions it uses. */
export function questionScreen(state: QuestionState, tools: ScreenTools): HTMLElement {
  const fact = factDefinition(state.walk.fact);
  return h('section', { class: 'screen question' },
    h('p', { class: 'context', text: state.walk.context.label }),
    h('h2', { text: tools.fill(fact.prompt), attrs: { tabindex: '-1' } }),
    detailsList(fact, tools),
    optionButtons(fact.options, state.previousAnswer, tools),
    fact.birthDateHelper ? birthDateHelper(tools) : null,
    tools.definitions.termButtons(fact.terms ?? []),
    h('nav', { class: 'screen-nav' }, button('Back', tools.actions.back), button('Start over', tools.actions.startOver)));
}

function detailsList(fact: FactDefinition, tools: ScreenTools): HTMLElement | null {
  if (!fact.details?.length) return null;
  return h('ul', { class: 'details' }, ...fact.details.map((line) => h('li', { text: tools.fill(line) })));
}

function optionButtons(options: readonly AnswerOption[], previous: string | undefined, tools: ScreenTools): HTMLElement {
  const buttons = options.map((option, index) => {
    const earlier = option.value === previous;
    const label = tools.fill(option.label) + (earlier ? '  (your earlier answer)' : '');
    const answer = button(label, () => tools.actions.answer(option.value), `button option${earlier ? ' earlier' : ''}`);
    answer.dataset.shortcut = String(index + 1);
    return answer;
  });
  return h('div', { class: options.length === 2 ? 'options two' : 'options many' }, ...buttons);
}

/** Lets the volunteer type a birth date instead of working out the age band. */
function birthDateHelper(tools: ScreenTools): HTMLElement {
  const input = h('input', { attrs: { type: 'date', id: 'birth-date' } });
  const use = button('Use this birth date', () => {
    if (!input.value) throw new Error('Enter a birth date first, or choose an age above.');
    tools.actions.answer(ageBandFromBirthDate(new Date(`${input.value}T00:00:00`), tools.details.taxYear));
  });
  return h('div', { class: 'birth-date' },
    h('label', { text: 'Or work it out from the birth date:', attrs: { for: 'birth-date' } }), input, use);
}
