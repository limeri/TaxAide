import { Relationship as R } from './choices';

/** Which relationships pass which of the charts' relationship tests. */

const QUALIFYING_CHILD: readonly string[] = [
  R.child, R.stepchild, R.fosterChild, R.grandchild, R.sibling, R.nieceNephew,
  R.siblingDescendant, R.stepsibling, R.stepsiblingDescendant,
];

const QUALIFYING_RELATIVE: readonly string[] = [
  R.child, R.stepchild, R.fosterChild, R.grandchild, R.sibling, R.nieceNephew,
  R.stepsibling, R.parent, R.ancestor, R.auntUncle, R.stepparent, R.inLaw,
];

/**
 * Chart 1, box 4: son, daughter, stepchild, foster child, sibling, stepsibling, or a descendant of any of them.
 * @param relationship - A Relationship value.
 * @returns True when the relationship is on the qualifying child list.
 */
export function fitsQualifyingChildList(relationship: string): boolean {
  return QUALIFYING_CHILD.includes(relationship);
}

/**
 * Chart 2, box 3: the relatives who can be a qualifying relative without living with you.
 * @param relationship - A Relationship value.
 * @returns True when the relationship is on that list.
 */
export function fitsQualifyingRelativeList(relationship: string): boolean {
  return QUALIFYING_RELATIVE.includes(relationship);
}

/**
 * Footnotes 1 and 4: a married taxpayer living apart can file HOH for a child, stepchild or foster child.
 * @param relationship - A Relationship value.
 * @returns True for a son, daughter, adopted child, stepchild or foster child.
 */
export function isChildStepchildOrFosterChild(relationship: string): boolean {
  return relationship === R.child || relationship === R.stepchild || relationship === R.fosterChild;
}

/**
 * Footnote 2: QSS needs a child or stepchild (not a foster child or grandchild).
 * @param relationship - A Relationship value.
 * @returns True for a son, daughter, adopted child or stepchild.
 */
export function isChildOrStepchild(relationship: string): boolean {
  return relationship === R.child || relationship === R.stepchild;
}

/**
 * Your son, daughter or adopted child: you are a parent (for the tiebreaker and custody rules a stepparent is not).
 * @param relationship - A Relationship value.
 * @returns True for a son, daughter or adopted child.
 */
export function isYourChild(relationship: string): boolean {
  return relationship === R.child;
}

/**
 * Your child, stepchild or grandchild, who is always younger than you.
 * @param relationship - A Relationship value.
 * @returns True for a child, stepchild or grandchild.
 */
export function isYourDescendant(relationship: string): boolean {
  return relationship === R.child || relationship === R.stepchild || relationship === R.grandchild;
}
