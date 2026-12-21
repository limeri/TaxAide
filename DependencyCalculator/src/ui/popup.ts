import { button, h } from './dom';

/** A pop-up window built on the browser's own dialog element (Esc closes it, focus stays inside). */
export class Popup {
  private readonly dialog: HTMLDialogElement;

  constructor(host: HTMLElement) {
    this.dialog = h('dialog', { class: 'popup' });
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.dialog.close();
    });
    host.append(this.dialog);
  }

  show(title: string, ...content: Node[]): void {
    const heading = h('h2', { text: title });
    const close = button('Close', () => this.dialog.close(), 'button primary');
    this.dialog.replaceChildren(h('div', { class: 'popup-body' }, heading, ...content, h('div', { class: 'popup-actions' }, close)));
    if (this.dialog.open) this.dialog.close();
    this.dialog.showModal();
    close.focus();
  }
}
