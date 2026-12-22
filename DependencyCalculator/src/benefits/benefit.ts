/** The 11 benefits on the results page, in the order they are shown. */
export const BENEFITS = [
  { id: 'dependentChild', label: 'Dependent as a child' },
  { id: 'dependentRelative', label: 'Dependent as a relative' },
  { id: 'headOfHousehold', label: 'HOH filing status' },
  { id: 'survivingSpouse', label: 'QSS filing status' },
  { id: 'childCare', label: 'Child/Dependent Care' },
  { id: 'medical', label: 'Medical Expense Deduction' },
  { id: 'childTaxCredit', label: 'Child Tax Credit' },
  { id: 'otherDependents', label: 'Credit for other dependents' },
  { id: 'earnedIncome', label: 'Earned Income Tax Credit' },
  { id: 'lifetimeLearning', label: 'Lifetime Learning Credit' },
  { id: 'americanOpportunity', label: 'American Opportunity Credit' },
] as const;

/** The id of one of the 11 benefits. */
export type BenefitId = (typeof BENEFITS)[number]['id'];

/**
 * Looks up the name the results page shows for a benefit.
 * @param id - The benefit.
 * @returns Its label, such as "Child Tax Credit".
 */
export function benefitLabel(id: BenefitId): string {
  return BENEFITS.find((b) => b.id === id)!.label;
}
