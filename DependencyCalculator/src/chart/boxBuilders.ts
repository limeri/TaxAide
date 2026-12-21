import type { AnswerReader } from '../model/answers';
import { DecisionBox, JumpBox, ResultBox, type Branch, type BoxId } from './box';

/** Short builders so the chart tables read like the PDF. Box ids are "chart.box", such as "1.16". */

export function boxLabel(id: BoxId): string {
  const [chart, box] = id.split('.');
  return `Chart ${chart} · Box ${box}`;
}

function branch(target: BoxId | Branch): Branch {
  return typeof target === 'string' ? { to: target } : target;
}

export function decide(
  id: BoxId,
  test: (answers: AnswerReader) => boolean,
  yes: BoxId | Branch,
  no: BoxId | Branch,
  label = boxLabel(id),
): DecisionBox {
  return new DecisionBox(id, label, test, branch(yes), branch(no));
}

export function jump(id: BoxId, to: BoxId): JumpBox {
  return new JumpBox(id, boxLabel(id), to);
}

export function result(id: BoxId, label = boxLabel(id)): ResultBox {
  return new ResultBox(id, label);
}
