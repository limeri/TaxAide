import type { QuestionState } from '../interview/interviewStates';
import { ageBandFromBirthDate } from '../model/ages';
import { factDefinition } from '../model/factCatalog';
import type { AnswerOption, FactDefinition } from '../model/factDefinition';
import { button, h } from './dom';
import type { InterviewActions, ScreenTools } from './screenTools';

/** What a question needs, whether it is about one taxpayer or a household. */
export interface QuestionTools extends Pick<ScreenTools, 'definitions' | 'fill'> {
  readonly details: { readonly taxYear: number };
  readonly actions: Pick<InterviewActions, 'answer' | 'back' | 'startOver'>;
}

/**
 * Builds the screen for one taxpayer's question.
 * @param state - The question to show, and the earlier answer if it is asked again.
 * @param tools - Fills text and runs the answer, Back and Start over actions.
 * @returns The screen.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function questionScreen(state: QuestionState, tools: ScreenTools): HTMLElement {
  return questionView(factDefinition(state.walk.fact), state.walk.context.label, state.previousAnswer, tools);
}

/**
 * Builds one question's screen: the prompt, any notes, one button per answer, and the definitions it uses.
 * @param fact - The question.
 * @param label - The label above it.
 * @param previous - The earlier answer, if the question is asked again.
 * @param tools - Fills text and runs the answer, Back and Start over actions.
 * @returns The screen.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
export function questionView(fact: FactDefinition, label: string, previous: string | undefined, tools: QuestionTools): HTMLElement {
  return h('section', { class: 'screen question' },
    h('p', { class: 'context', text: label }),
    h('h2', { text: tools.fill(fact.prompt), attrs: { tabindex: '-1' } }),
    detailsList(fact, tools),
    optionButtons(fact.options, previous, tools),
    fact.birthDateHelper ? birthDateHelper(tools) : null,
    tools.definitions.termButtons(fact.terms ?? []),
    h('nav', { class: 'screen-nav' }, button('Back', tools.actions.back), button('Start over', tools.actions.startOver)));
}

/**
 * Builds the bullet list of notes under a question.
 * @param fact - The question.
 * @param tools - Fills placeholders in the notes.
 * @returns The list, or null when the question has no notes.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
function detailsList(fact: FactDefinition, tools: QuestionTools): HTMLElement | null {
  if (!fact.details?.length) return null;
  return h('ul', { class: 'details' }, ...fact.details.map((line) => h('li', { text: tools.fill(line) })));
}

/**
 * Builds one button per answer, marking the earlier answer and numbering them for the keyboard shortcuts.
 * @param options - The answers.
 * @param previous - The earlier answer, if the question is asked again.
 * @param tools - Fills placeholders and runs the answer action.
 * @returns The row of buttons.
 * @throws {Error} When the tax year isn't supported, from filling text placeholders.
 */
function optionButtons(options: readonly AnswerOption[], previous: string | undefined, tools: QuestionTools): HTMLElement {
  const buttons = options.map((option, index) => {
    const earlier = option.value === previous;
    const label = tools.fill(option.label) + (earlier ? '  (your earlier answer)' : '');
    const answer = button(label, () => tools.actions.answer(option.value), `button option${earlier ? ' earlier' : ''}`);
    answer.dataset.shortcut = String(index + 1);
    return answer;
  });
  return h('div', { class: options.length === 2 ? 'options two' : 'options many' }, ...buttons);
}

/**
 * Builds the birth-date box that answers the age question for the volunteer.
 * Pressing its button with no date, or a date after the tax year, shows an error through the handler.
 * @param tools - The tax year and the answer action.
 * @returns The birth-date row.
 */
function birthDateHelper(tools: QuestionTools): HTMLElement {
  const input = h('input', { attrs: { type: 'date', id: 'birth-date' } });
  const use = button('Use this birth date', () => {
    if (!input.value) throw new Error('Enter a birth date first, or choose an age above.');
    tools.actions.answer(ageBandFromBirthDate(new Date(`${input.value}T00:00:00`), tools.details.taxYear));
  });
  return h('div', { class: 'birth-date' },
    h('label', { text: 'Or work it out from the birth date:', attrs: { for: 'birth-date' } }), input, use);
}
