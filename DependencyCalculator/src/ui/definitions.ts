import { allTermIds, GLOSSARY, type TermId } from '../model/glossary';
import { button, h } from './dom';
import type { Popup } from './popup';

/** Shows definitions: one term from a "?" button, or the full list from the header. */
export class DefinitionsView {
  /**
   * @param popup - Shows the definitions.
   * @param fill - Fills text placeholders such as {year}.
   */
  constructor(private readonly popup: Popup, private readonly fill: (text: string) => string) {}

  /**
   * Builds a row of "?" buttons for the terms a question or result uses.
   * @param terms - The terms to offer.
   * @returns The row, or null when there are no terms.
   */
  termButtons(terms: readonly TermId[]): HTMLElement | null {
    if (!terms.length) return null;
    const buttons = terms.map((term) =>
      button(`? ${GLOSSARY[term].term}`, () => this.showTerm(term), 'term-button'));
    return h('div', { class: 'terms' }, h('span', { class: 'terms-label', text: 'What do these mean?' }), ...buttons);
  }

  /**
   * Shows one term's definition in the pop-up.
   * @param term - The term to show.
   * @throws {Error} When the tax year isn't supported, from filling text placeholders.
   */
  showTerm(term: TermId): void {
    this.popup.show(GLOSSARY[term].term, ...this.paragraphs(term));
  }

  /**
   * Shows every definition, in alphabetical order, in the pop-up.
   * @throws {Error} When the tax year isn't supported, from filling text placeholders.
   */
  showAll(): void {
    const entries = allTermIds().map((term) =>
      h('section', { class: 'definition' }, h('h3', { text: GLOSSARY[term].term }), ...this.paragraphs(term)));
    this.popup.show('Definitions', ...entries);
  }

  /**
   * Builds one paragraph per line of a definition.
   * @param term - The term.
   * @returns The paragraphs.
   * @throws {Error} When the tax year isn't supported, from filling text placeholders.
   */
  private paragraphs(term: TermId): HTMLElement[] {
    return GLOSSARY[term].text.map((line) => h('p', { text: this.fill(line) }));
  }
}
