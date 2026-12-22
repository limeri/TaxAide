import type { AnswerReader } from '../model/answers';
import { DecisionBox, JumpBox, ResultBox, type Branch, type BoxId } from './box';

/** Short builders so the chart tables read like the PDF. Box ids are "chart.box", such as "1.16". */

/**
 * Names a box the way the screen shows it.
 * @param id - A box id such as "1.16".
 * @returns The label, such as "Chart 1 · Box 16".
 */
export function boxLabel(id: BoxId): string {
  const [chart, box] = id.split('.');
  return `Chart ${chart} · Box ${box}`;
}

/**
 * Turns a bare box id into an arrow with no reason; an arrow passes through as it is.
 * @param target - A box id, or an arrow with its reason.
 * @returns The arrow.
 */
function branch(target: BoxId | Branch): Branch {
  return typeof target === 'string' ? { to: target } : target;
}

/**
 * Builds a question box.
 * @param id - The box id, such as "1.16".
 * @param test - Reads the answers and returns the box's Yes or No.
 * @param yes - Where Yes goes: a box id, or an arrow with the reason to show.
 * @param no - Where No goes: a box id, or an arrow with the reason to show.
 * @param label - How the box is named on screen; defaults to its chart and box number.
 * @returns The decision box.
 */
export function decide(
  id: BoxId,
  test: (answers: AnswerReader) => boolean,
  yes: BoxId | Branch,
  no: BoxId | Branch,
  label = boxLabel(id),
): DecisionBox {
  return new DecisionBox(id, label, test, branch(yes), branch(no));
}

/**
 * Builds a "Go to ..." box.
 * @param id - The box id.
 * @param to - The box it points at.
 * @returns The jump box.
 */
export function jump(id: BoxId, to: BoxId): JumpBox {
  return new JumpBox(id, boxLabel(id), to);
}

/**
 * Builds a shaded result box.
 * @param id - The box id.
 * @param label - How the box is named on screen; defaults to its chart and box number.
 * @returns The result box.
 */
export function result(id: BoxId, label = boxLabel(id)): ResultBox {
  return new ResultBox(id, label);
}
