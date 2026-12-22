import { button, h } from './dom';

/** A pop-up window built on the browser's own dialog element (Esc closes it, focus stays inside). */
export class Popup {
  private readonly dialog: HTMLDialogElement;

  /**
   * Adds the hidden dialog to the page. Clicking outside it closes it.
   * @param host - The element to put the dialog in.
   */
  constructor(host: HTMLElement) {
    this.dialog = h('dialog', { class: 'popup' });
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.dialog.close();
    });
    host.append(this.dialog);
  }

  /**
   * Opens the pop-up with new content, replacing any already showing, and puts focus on Close.
   * @param title - The pop-up's heading.
   * @param content - What to show under the heading.
   */
  show(title: string, ...content: Node[]): void {
    const heading = h('h2', { text: title });
    const close = button('Close', () => this.dialog.close(), 'button primary');
    this.dialog.replaceChildren(h('div', { class: 'popup-body' }, heading, ...content, h('div', { class: 'popup-actions' }, close)));
    if (this.dialog.open) this.dialog.close();
    this.dialog.showModal();
    close.focus();
  }
}
