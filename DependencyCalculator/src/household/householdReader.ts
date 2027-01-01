import { YES } from '../model/choices';
import type { HouseholdFactId } from './householdFacts';

/** Signals that a household fact hasn't been answered yet. Not an error: the household walker asks that question. */
export class NeedsHouseholdAnswer {
  constructor(readonly factId: HouseholdFactId) {}
}

/** Reads the household's answers, and notes each fact it reads, in order, for the "Your answers" list. */
export class HouseholdReader {
  private readonly factsUsed = new Set<HouseholdFactId>();

  constructor(private readonly answers: ReadonlyMap<HouseholdFactId, string>) {}

  /**
   * Reads one answer.
   * @param id - The fact to read.
   * @returns The answer's value.
   * @throws {NeedsHouseholdAnswer} When it hasn't been answered yet.
   */
  value(id: HouseholdFactId): string {
    const value = this.answers.get(id);
    if (value === undefined) throw new NeedsHouseholdAnswer(id);
    this.factsUsed.add(id);
    return value;
  }

  /**
   * Reads a Yes/No answer.
   * @param id - The fact to read.
   * @returns True when the answer is Yes.
   * @throws {NeedsHouseholdAnswer} When it hasn't been answered yet.
   */
  yes(id: HouseholdFactId): boolean {
    return this.value(id) === YES;
  }

  used(): readonly HouseholdFactId[] {
    return [...this.factsUsed];
  }
}
