import { MonthsTogether as M } from './choices';

/** The residency tests the charts ask, read from how many months the person lived with the taxpayer. */

/**
 * Chart 1, box 13 and Chart 2, box 22: more than half the year means 7 months or more.
 * @param months - A MonthsTogether value.
 * @returns True for 7 to 11 or 12 months.
 */
export function livedOverHalfYear(months: string): boolean {
  return months === M.from7to11 || months === M.twelve;
}

/**
 * Chart 2, box 4 and the QSS test: all year.
 * @param months - A MonthsTogether value.
 * @returns True for 12 months.
 */
export function livedAllYear(months: string): boolean {
  return months === M.twelve;
}
