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

  /** The answer for a fact; throws NeedsAnswer when it hasn't been answered yet. */
  value(id: FactId): string {
    const value = this.answers.valueOf(id);
    if (value === undefined) throw new NeedsAnswer(id);
    if (!this.factsUsed.includes(id)) this.factsUsed.push(id);
    return value;
  }

  /** The answer if one was given, without asking for it; for questions that only matter sometimes. */
  known(id: FactId): string | undefined {
    return this.answers.has(id) ? this.value(id) : undefined;
  }

  yes(id: FactId): boolean {
    return this.value(id) === YES;
  }

  /** Records a Yes/No answer worked out from earlier answers, without asking it, and returns it. */
  inferYes(id: FactId, yes: boolean): boolean {
    return this.infer(id, yes ? YES : NO) === YES;
  }

  /** Records an answer worked out from earlier answers, without asking it, and returns it. */
  infer(id: FactId, value: string): string {
    if (!this.factsUsed.includes(id)) this.factsUsed.push(id);
    if (!this.answers.has(id)) this.workedOut.set(id, value);
    return value;
  }

  is(id: FactId, choice: string): boolean {
    return this.value(id) === choice;
  }

  /** Every fact read, asked or worked out, in the order the walk needed them. */
  listed(): readonly FactId[] {
    return this.factsUsed;
  }

  /** The facts that were asked (not worked out). */
  used(): readonly FactId[] {
    return this.factsUsed.filter((id) => !this.workedOut.has(id));
  }

  /** The answers worked out from earlier answers. */
  inferred(): ReadonlyMap<FactId, string> {
    return this.workedOut;
  }
}
