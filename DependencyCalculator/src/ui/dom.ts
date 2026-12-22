/** A small helper for building page elements without a framework. */

/** Something h() can put inside an element; null, undefined and false are skipped. */
type Child = Node | string | null | undefined | false;

/** The settings h() can give a new element. */
export interface ElementProps {
  readonly class?: string;
  readonly text?: string;
  readonly attrs?: Record<string, string>;
  readonly onClick?: (event: Event) => void;
}

/**
 * Builds a page element.
 * @param tag - The element's tag name, such as 'div'.
 * @param props - Its class, text, attributes and click handler.
 * @param children - Elements and text to put inside it, in order; empty ones are skipped.
 * @returns The new element.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: ElementProps = {},
  ...children: readonly Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (props.class) element.className = props.class;
  if (props.text !== undefined) element.textContent = props.text;
  for (const [name, value] of Object.entries(props.attrs ?? {})) element.setAttribute(name, value);
  if (props.onClick) element.addEventListener('click', props.onClick);
  for (const child of children) if (child) element.append(child);
  return element;
}

/**
 * Builds a button that does not submit forms.
 * @param label - The button's text.
 * @param onClick - What pressing it does.
 * @param className - Its CSS class.
 * @returns The new button.
 */
export function button(label: string, onClick: () => void, className = 'button'): HTMLButtonElement {
  return h('button', { class: className, text: label, attrs: { type: 'button' }, onClick: () => onClick() });
}
