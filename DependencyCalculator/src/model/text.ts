import type { CaseDetails } from './caseDetails';
import { figuresFor } from './taxYear';

/** Fills the placeholders in question and explanation text. */

/**
 * Fills the placeholders that question and explanation text can use: {dep}, {Dep}, {year}, {threshold},
 * {deathYears}; for the results, which speak to the taxpayer, {you} / {You} ("you or your spouse" on a joint
 * return) and {youBoth}; and for the questions, which the volunteer reads, the taxpayer placeholders
 * (see taxpayerPlaceholders). Unknown placeholders are left as they are.
 * @param template - Text with placeholders.
 * @param details - The tax year and names from the first screen.
 * @param filingJointly - Whether the taxpayer files a joint return.
 * @returns The text with every known placeholder filled in.
 * @throws {Error} When the tax year isn't supported.
 */
export function fillText(template: string, details: CaseDetails, filingJointly = false): string {
  const values = placeholderValues(details, filingJointly);
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

/**
 * Works out the text for each placeholder.
 * @param details - The tax year and names from the first screen.
 * @param filingJointly - Whether the taxpayer files a joint return.
 * @returns The text for each placeholder, by name.
 * @throws {Error} When the tax year isn't supported.
 */
function placeholderValues(details: CaseDetails, filingJointly: boolean): Record<string, string> {
  const dependent = details.dependentName.trim() || 'the possible dependent';
  const you = filingJointly ? 'you or your spouse' : 'you';
  const year = details.taxYear;
  return {
    dep: dependent,
    Dep: capitalize(dependent),
    you,
    You: capitalize(you),
    youBoth: filingJointly ? 'both you and your spouse' : 'you',
    ...taxpayerPlaceholders(details.taxpayerName.trim(), filingJointly),
    year: String(year),
    threshold: '$' + figuresFor(year).relativeIncomeLimit.toLocaleString('en-US'),
    deathYears: `${year - 2} or ${year - 1}`,
  };
}

/**
 * Works out the placeholders that name the taxpayer in the questions: {tp} / {Tp} (the name, or "the
 * taxpayer"), {tps} / {Tps} (its possessive), {tpOrSpouse} / {TpOrSpouse} ("Pat or spouse" on a joint return)
 * and {tpBoth} ("both Pat and spouse" on a joint return).
 * @param name - The taxpayer's name from the first screen, or empty.
 * @param filingJointly - Whether the taxpayer files a joint return.
 * @returns The text for each of those placeholders, by name.
 */
function taxpayerPlaceholders(name: string, filingJointly: boolean): Record<string, string> {
  const tp = name || 'the taxpayer';
  const tpOrSpouse = filingJointly ? `${tp} or spouse` : tp;
  return {
    tp,
    Tp: capitalize(tp),
    tps: `${tp}'s`,
    Tps: capitalize(`${tp}'s`),
    tpOrSpouse,
    TpOrSpouse: capitalize(tpOrSpouse),
    tpBoth: filingJointly ? `both ${tp} and spouse` : tp,
  };
}

/**
 * Capitalizes the first letter, for placeholders that start a sentence.
 * @param text - The text to capitalize.
 * @returns The text with its first letter in upper case.
 */
function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
