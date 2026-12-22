import type { CaseDetails } from './caseDetails';
import { figuresFor } from './taxYear';

/** Fills the placeholders in question and explanation text. */

/**
 * Fills the placeholders that question and explanation text can use: {dep}, {Dep}, {year}, {threshold},
 * {deathYears}, {you} / {You} ("you or your spouse" on a joint return) and {youBoth} ("both you and your spouse").
 * Unknown placeholders are left as they are.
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
    year: String(year),
    threshold: '$' + figuresFor(year).relativeIncomeLimit.toLocaleString('en-US'),
    deathYears: `${year - 2} or ${year - 1}`,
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
