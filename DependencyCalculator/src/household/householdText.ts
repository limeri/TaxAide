import type { CaseDetails } from '../model/caseDetails';
import { fillText } from '../model/text';
import type { Claimant } from './householdRules';

/** The tax year and the names from the household start screen; names may be empty. */
export interface HouseholdDetails {
  readonly taxYear: number;
  readonly parentName: string;
  readonly childName: string;
  readonly grandparentName: string;
}

/** Someone in the household, as named in the text. */
export type Person = Claimant | 'child';

/**
 * Names one person, or says who they are when no name was given.
 * @param person - The person.
 * @param details - The names.
 * @returns The name, or "the parent", "the child", "the grandparent" or "the other parent".
 */
export function nameOf(person: Person, details: HouseholdDetails): string {
  const names: Record<Person, string> = {
    parent: details.parentName, child: details.childName, grandparent: details.grandparentName, other: '',
  };
  return names[person].trim() || (person === 'other' ? 'the other parent' : `the ${person}`);
}

/**
 * Fills the placeholders in household text: {parent}, {child}, {grandparent} and {other} (capitalized to start a
 * sentence), then the year and limit placeholders that all text can use.
 * @param template - Text with placeholders.
 * @param details - The tax year and names.
 * @returns The filled-in text.
 * @throws {Error} When the tax year isn't supported.
 */
export function fillHouseholdText(template: string, details: HouseholdDetails): string {
  const named = template.replace(/\{(parent|child|grandparent|other)\}/gi, (whole, key: string) => {
    const name = nameOf(key.toLowerCase() as Person, details);
    return whole[1] === key[0]?.toUpperCase() ? name.charAt(0).toUpperCase() + name.slice(1) : name;
  });
  return fillText(named, { taxYear: details.taxYear, taxpayerName: '', dependentName: '' });
}

/**
 * Names the two people in one claim, for filling in the charts' own explanations.
 * @param taxpayer - Who claims.
 * @param dependent - Who is claimed.
 * @param details - The tax year and names.
 * @returns The case details for that claim.
 */
export function claimDetails(taxpayer: Person, dependent: Person, details: HouseholdDetails): CaseDetails {
  return { taxYear: details.taxYear, taxpayerName: nameOf(taxpayer, details), dependentName: nameOf(dependent, details) };
}
