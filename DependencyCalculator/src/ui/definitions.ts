import { allTermIds, GLOSSARY, type TermId } from '../model/glossary';
import { button, h } from './dom';
import type { Popup } from './popup';

/** Shows definitions: one term from a "?" button, or the full list from the header. */
export class DefinitionsView {
  constructor(private readonly popup: Popup, private readonly fill: (text: string) => string) {}

  /** A row of "?" buttons for the terms a question or result uses. */
  termButtons(terms: readonly TermId[]): HTMLElement | null {
    if (!terms.length) return null;
    const buttons = terms.map((term) =>
      button(`? ${GLOSSARY[term].term}`, () => this.showTerm(term), 'term-button'));
    return h('div', { class: 'terms' }, h('span', { class: 'terms-label', text: 'What do these mean?' }), ...buttons);
  }

  showTerm(term: TermId): void {
    this.popup.show(GLOSSARY[term].term, ...this.paragraphs(term));
  }

  showAll(): void {
    const entries = allTermIds().map((term) =>
      h('section', { class: 'definition' }, h('h3', { text: GLOSSARY[term].term }), ...this.paragraphs(term)));
    this.popup.show('Definitions', ...entries);
  }

  private paragraphs(term: TermId): HTMLElement[] {
    return GLOSSARY[term].text.map((line) => h('p', { text: this.fill(line) }));
  }
}
