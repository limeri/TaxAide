import type { CaseDetails } from './caseDetails';
import { figuresFor } from './taxYear';

/** Fills the placeholders that question and explanation text can use: {dep}, {Dep}, {year}, {threshold}, {deathYears}. */
export function fillText(template: string, details: CaseDetails): string {
  const values = placeholderValues(details);
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

function placeholderValues(details: CaseDetails): Record<string, string> {
  const dependent = details.dependentName.trim() || 'this person';
  const year = details.taxYear;
  return {
    dep: dependent,
    Dep: dependent.charAt(0).toUpperCase() + dependent.slice(1),
    year: String(year),
    threshold: '$' + figuresFor(year).relativeIncomeLimit.toLocaleString('en-US'),
    deathYears: `${year - 2} or ${year - 1}`,
  };
}
