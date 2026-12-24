import { FACT_CATALOG, factDefinition, type FactId } from '../src/model/factCatalog';
import { fillText } from '../src/model/text';

/** The wording of the questions, which the volunteer reads, and the placeholders that fill in names. */

const NAMED = { taxYear: 2026, taxpayerName: 'Pat', dependentName: 'Sam' };
const UNNAMED = { taxYear: 2026, taxpayerName: '', dependentName: '' };

/**
 * Collects every piece of text a question shows: the prompt, its notes and its answer labels.
 * @param fact - The question.
 * @returns The texts, with placeholders unfilled.
 */
function questionTexts(fact: FactId): string[] {
  const definition = factDefinition(fact);
  return [definition.prompt, ...(definition.details ?? []), ...definition.options.map((option) => option.label)];
}

describe('question wording (issue 2)', () => {
  it('names the taxpayer instead of saying "you"', () => {
    const saysYou = (Object.keys(FACT_CATALOG) as FactId[])
      .flatMap(questionTexts)
      .filter((text) => /\byour?\b|\byourself\b|\{you/i.test(text));
    expect(saysYou).toEqual([]);
  });

  it('uses the taxpayer name, or "the taxpayer" when none is given', () => {
    expect(fillText('Was {tp} married? {Tps} spouse died.', NAMED)).toBe('Was Pat married? Pat\'s spouse died.');
    expect(fillText('Was {tp} married? {Tps} spouse died.', UNNAMED)).toBe('Was the taxpayer married? The taxpayer\'s spouse died.');
  });

  it('includes the spouse on a joint return', () => {
    expect(fillText('Is {dep} related to {tpOrSpouse}?', NAMED, true)).toBe('Is Sam related to Pat or spouse?');
    expect(fillText('Is {dep} older than {tpBoth}?', UNNAMED, true)).toBe('Is the possible dependent older than both the taxpayer and spouse?');
    expect(fillText('Is {dep} older than {tpBoth}?', NAMED)).toBe('Is Sam older than Pat?');
  });
});
