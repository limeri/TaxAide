import { AgeBand as A } from './choices';

/** Age tests on the age band chosen for the dependent's age at the end of the year. */

const UNDER_13: readonly string[] = [A.bornThisYear, A.from1to12];
const UNDER_17: readonly string[] = [...UNDER_13, A.thirteen, A.from14to16];
const UNDER_19: readonly string[] = [...UNDER_17, A.seventeen, A.eighteen];

/**
 * Checks for a child under 13, the care credit's age limit.
 * @param age - An AgeBand value.
 * @returns True for born this year or 1 to 12.
 */
export function isUnder13(age: string): boolean {
  return UNDER_13.includes(age);
}

/**
 * Checks for someone 13 or younger: too young to be married or to file a joint return, so those questions are skipped.
 * @param age - An AgeBand value.
 * @returns True for 13 or younger.
 */
export function isThirteenOrYounger(age: string): boolean {
  return UNDER_13.includes(age) || age === A.thirteen;
}

/**
 * Checks for a child under 17, the Child Tax Credit's age limit.
 * @param age - An AgeBand value.
 * @returns True for 16 or younger.
 */
export function isUnder17(age: string): boolean {
  return UNDER_17.includes(age);
}

/**
 * Checks for someone under 19, the qualifying child age limit (Chart 1, box 6).
 * @param age - An AgeBand value.
 * @returns True for 18 or younger.
 */
export function isUnder19(age: string): boolean {
  return UNDER_19.includes(age);
}

/**
 * Checks whether box 7's student question applies: only to someone 19 to 23; at 24 or older the answer is No.
 * @param age - An AgeBand value.
 * @returns True for 19 to 23.
 */
export function isStudentAge(age: string): boolean {
  return age === A.from19to23;
}

/**
 * Picks the age band for a birth date, counting age on December 31 of the tax year.
 * @param birthDate - The date of birth.
 * @param taxYear - The tax year, such as 2026.
 * @returns The AgeBand value for that age.
 * @throws {Error} When the birth date is after the tax year.
 */
export function ageBandFromBirthDate(birthDate: Date, taxYear: number): string {
  const age = taxYear - birthDate.getFullYear();
  if (age < 0) throw new Error('That birth date is after the tax year. Check the date and try again.');
  if (age === 0) return A.bornThisYear;
  return ageBandForAge(age);
}

/**
 * Finds the age band an age falls in.
 * @param age - Age in whole years on December 31, at least 1.
 * @returns The AgeBand value.
 */
function ageBandForAge(age: number): string {
  const bands: [number, string][] = [
    [12, A.from1to12], [13, A.thirteen], [16, A.from14to16], [17, A.seventeen],
    [18, A.eighteen], [23, A.from19to23],
  ];
  return bands.find(([top]) => age <= top)?.[1] ?? A.over23;
}
