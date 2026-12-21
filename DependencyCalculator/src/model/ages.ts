import { AgeBand as A } from './choices';

/** Age tests on the age band chosen for the dependent's age at the end of the year. */

const UNDER_13: readonly string[] = [A.bornThisYear, A.from1to12];
const UNDER_17: readonly string[] = [...UNDER_13, A.thirteen, A.from14to16];
const UNDER_19: readonly string[] = [...UNDER_17, A.seventeen, A.eighteen];

export function isUnder13(age: string): boolean {
  return UNDER_13.includes(age);
}

/** 13 or younger: too young to be married or to file a joint return, so those questions are skipped. */
export function isThirteenOrYounger(age: string): boolean {
  return UNDER_13.includes(age) || age === A.thirteen;
}

export function isUnder17(age: string): boolean {
  return UNDER_17.includes(age);
}

export function isUnder19(age: string): boolean {
  return UNDER_19.includes(age);
}

/** Box 7 only asks about school for someone 19 to 23; at 24 or older the answer is No. */
export function isStudentAge(age: string): boolean {
  return age === A.from19to23;
}

/** Picks the age band for a birth date, counting age on December 31 of the tax year. */
export function ageBandFromBirthDate(birthDate: Date, taxYear: number): string {
  const age = taxYear - birthDate.getFullYear();
  if (age < 0) throw new Error('That birth date is after the tax year. Check the date and try again.');
  if (age === 0) return A.bornThisYear;
  return ageBandForAge(age);
}

function ageBandForAge(age: number): string {
  const bands: [number, string][] = [
    [12, A.from1to12], [13, A.thirteen], [16, A.from14to16], [17, A.seventeen],
    [18, A.eighteen], [23, A.from19to23],
  ];
  return bands.find(([top]) => age <= top)?.[1] ?? A.over23;
}
