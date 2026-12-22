import { DEPENDENT_FACTS } from './dependentFacts';
import type { FactDefinition } from './factDefinition';
import { FOLLOW_UP_FACTS } from './followUpFacts';
import { TAXPAYER_FACTS } from './taxpayerFacts';

/** Every question the calculator can ask, looked up by fact id. */
export const FACT_CATALOG = { ...TAXPAYER_FACTS, ...DEPENDENT_FACTS, ...FOLLOW_UP_FACTS };

/** The id of one question in the catalog. */
export type FactId = keyof typeof FACT_CATALOG;

export function factDefinition(id: FactId): FactDefinition {
  return FACT_CATALOG[id];
}

/**
 * Checks whether a string names a question in the catalog.
 * @param id - The string to check.
 * @returns True when it is a FactId.
 */
export function isFactId(id: string): id is FactId {
  return Object.hasOwn(FACT_CATALOG, id);
}
