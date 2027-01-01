import type { AnswerSource } from '../model/answers';
import type { FactId } from '../model/factCatalog';
import type { ClaimTable } from './claimTranslations';
import type { HouseholdReader } from './householdReader';
import type { ClaimContext } from './householdRules';

/** One claim's answers to the charts' questions, translated from the household's answers as the charts read them. */
export class ClaimAnswers implements AnswerSource {
  constructor(private readonly table: ClaimTable, private readonly household: HouseholdReader, private readonly context: ClaimContext) {}

  has(id: FactId): boolean {
    return this.table[id] !== undefined;
  }

  /**
   * Translates one chart question.
   * @param id - The chart's fact.
   * @returns The answer, or undefined when this claim has no translation for it.
   * @throws {NeedsHouseholdAnswer} When it needs a household fact not given yet.
   */
  valueOf(id: FactId): string | undefined {
    return this.table[id]?.(this.household, this.context);
  }

  /** Worked-out answers can't be overridden in a household; the household answer behind them is changed instead. */
  isOverridden(): boolean {
    return false;
  }
}
