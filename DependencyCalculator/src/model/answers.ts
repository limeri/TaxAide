import { NO, YES } from './choices';
import { factDefinition, type FactId } from './factCatalog';

/**
 * Signals that a chart box or benefit rule needs a fact nobody has answered yet.
 * It is not an error: the path walker catches it and asks that question.
 */
export class NeedsAnswer {
  constructor(readonly factId: FactId) {}
}

/** Stores the answers given so far, one value per fact. */
export class Answers {
  private readonly values = new Map<FactId, string>();

  has(id: FactId): boolean {
    return this.values.has(id);
  }

  valueOf(id: FactId): string | undefined {
    return this.values.get(id);
  }

  set(id: FactId, value: string): void {
    this.values.set(id, value);
  }

  remove(id: FactId): void {
    this.values.delete(id);
  }

  /** Clears the dependent's answers and keeps the taxpayer's, for checking another dependent. */
  keepTaxpayerAnswers(): void {
    for (const id of [...this.values.keys()]) {
      if (factDefinition(id).about === 'dependent') this.values.delete(id);
    }
  }

  clear(): void {
    this.values.clear();
  }
}

/**
 * Reads answers for chart boxes and benefit rules, and notes each fact it reads, in order, including
 * the ones worked out from earlier answers instead of asked.
 */
export class AnswerReader {
  private readonly factsUsed: FactId[] = [];
  private readonly workedOut = new Map<FactId, string>();

  constructor(private readonly answers: Answers) {}

  /**
   * Reads one answer and notes that the walk used it.
   * @param id - The fact to read.
   * @returns The answer's value, such as 'yes' or 'from7to11'.
   * @throws {NeedsAnswer} When the fact hasn't been answered yet, so the walker asks it.
   */
  value(id: FactId): string {
    const value = this.answers.valueOf(id);
    if (value === undefined) throw new NeedsAnswer(id);
    if (!this.factsUsed.includes(id)) this.factsUsed.push(id);
    return value;
  }

  /**
   * Reads an answer only if one was given, without asking for it; for questions that only matter sometimes.
   * @param id - The fact to read.
   * @returns The answer's value, or undefined when it hasn't been answered.
   */
  known(id: FactId): string | undefined {
    return this.answers.has(id) ? this.value(id) : undefined;
  }

  /**
   * Reads a Yes/No answer.
   * @param id - The fact to read.
   * @returns True when the answer is Yes.
   * @throws {NeedsAnswer} When the fact hasn't been answered yet.
   */
  yes(id: FactId): boolean {
    return this.value(id) === YES;
  }

  /**
   * Records a Yes/No answer worked out from earlier answers, without asking it.
   * @param id - The fact the answer is for.
   * @param yes - The worked-out answer.
   * @returns The same answer, so a caller can return it directly.
   */
  inferYes(id: FactId, yes: boolean): boolean {
    return this.infer(id, yes ? YES : NO) === YES;
  }

  /**
   * Records an answer worked out from earlier answers, without asking it. An answer the person
   * actually gave is never marked as worked out.
   * @param id - The fact the answer is for.
   * @param value - The worked-out answer's value.
   * @returns The same value, so a caller can return it directly.
   */
  infer(id: FactId, value: string): string {
    if (!this.factsUsed.includes(id)) this.factsUsed.push(id);
    if (!this.answers.has(id)) this.workedOut.set(id, value);
    return value;
  }

  /**
   * Checks whether an answer is one particular choice.
   * @param id - The fact to read.
   * @param choice - The value to compare with, such as Relationship.spouse.
   * @returns True when the answer is that choice.
   * @throws {NeedsAnswer} When the fact hasn't been answered yet.
   */
  is(id: FactId, choice: string): boolean {
    return this.value(id) === choice;
  }

  /** Every fact read, asked or worked out, in the order the walk needed them. */
  listed(): readonly FactId[] {
    return this.factsUsed;
  }

  /**
   * Lists the facts that were asked, leaving out the worked-out ones.
   * @returns The asked facts, in the order the walk needed them.
   */
  used(): readonly FactId[] {
    return this.factsUsed.filter((id) => !this.workedOut.has(id));
  }

  /** The answers worked out from earlier answers. */
  inferred(): ReadonlyMap<FactId, string> {
    return this.workedOut;
  }
}
