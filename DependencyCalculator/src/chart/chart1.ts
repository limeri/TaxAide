import { isStudentAge, isUnder19 } from '../model/ages';
import { Citizenship, DependentCitizenship, Relationship } from '../model/choices';
import {
  dependentFilesJointly, dependentMarried, inParentsCustody, monthsWithYou, noncustodialParent, olderThanYou,
  parentsFileSeparately, youAreParentStepparentOrFoster,
} from '../model/inferredAnswers';
import { fitsQualifyingChildList } from '../model/relationships';
import { winsTiebreaker } from '../model/tiebreaker';
import { livedOverHalfYear } from '../model/residency';
import type { ChartBox } from './box';
import { decide, jump, result } from './boxBuilders';

/** The hidden box that stops a spouse before box 4; it is not in the PDF, so the path summary leaves it out. */
export const SPOUSE_CHECK = 'spouse-check';

/** Chart 1: Qualifying Child (pages 1-3). Each entry matches the numbered box in the PDF. */

const page1: ChartBox[] = [
  decide('1.1', (a) => !a.is('depCitizenship', DependentCitizenship.none), SPOUSE_CHECK, '1.2'),
  decide('1.2', (a) => a.is('tpCitizenship', Citizenship.usCitizen) && a.yes('adopting'), SPOUSE_CHECK, '1.3'),
  decide('1.3', dependentMarried,
    { to: '1.9', because: '{Dep} is not a U.S. citizen, national or resident and was married.' }, '1.5'),
  decide('1.5', (a) => a.yes('fiveTests'),
    '1.12', { to: '1.9', because: '{Dep} does not meet the five qualifying child tests.' }),
  // Not a box in the PDF: a spouse is never a dependent, so stop before box 4's list sends one to Chart 2.
  decide(SPOUSE_CHECK, (a) => a.is('relationship', Relationship.spouse), 'spouse', '1.4', 'Chart 1 · Box 4'),
  decide('1.4', (a) => fitsQualifyingChildList(a.value('relationship')),
    '1.6', { to: '1.8', because: '{Dep}\'s relationship to you is not on the qualifying child list.' }),
  decide('1.6', (a) => isUnder19(a.value('depAge')), '1.10', '1.7'),
  decide('1.7', (a) => isStudentAge(a.value('depAge')) && a.yes('fullTimeStudent'), '1.10', '1.11'),
  decide('1.10', (a) => !olderThanYou(a), '1.13', '1.11'),
  decide('1.11', (a) => a.yes('disabled'),
    '1.13', { to: '1.8', because: '{Dep} does not meet the qualifying child age test and is not permanently and totally disabled.' }),
  decide('1.13', (a) => livedOverHalfYear(monthsWithYou(a)),
    '1.15', { to: '1.14', because: '{Dep} did not live with you for more than half the year.' }),
  jump('1.8', '2.1'),
  result('1.9'),
  result('1.12'),
  jump('1.14', '1.39'),
  jump('1.15', '1.16'),
];

const page2: ChartBox[] = [
  decide('1.16', (a) => a.yes('qualifyingChildOfAnother'), '1.17', '1.25'),
  decide('1.17', winsTiebreaker,
    '1.19', { to: '1.18', because: 'Under the tiebreaker rules, someone else has the right to claim {dep}.' }),
  decide('1.18', (a) => a.yes('tiebreakerWinnerAgreed'), '1.22', '1.20'),
  decide('1.19', (a) => a.yes('letSomeoneElseClaim'),
    { to: '1.23', because: 'You let someone else in your household claim {dep}.' }, '1.25'),
  decide('1.20', noncustodialParent,
    '1.21', { to: '1.23', because: 'Someone else wins the tiebreaker for {dep}.' }),
  decide('1.22', youAreParentStepparentOrFoster, '1.25', '1.24'),
  decide('1.24', (a) => a.yes('agiHighest'),
    '1.25', { to: '1.23', because: 'Your AGI is not higher than everyone else\'s who could claim {dep}.' }),
  decide('1.25', dependentFilesJointly,
    { to: '1.28', because: '{Dep} is filing a joint return.' }, '1.26'),
  decide('1.26', (a) => a.yes('tpCanBeClaimed'),
    { to: '1.27', because: 'Someone else can claim {you} as a dependent.' }, '1.29'),
  decide('1.29', (a) => a.yes('parentsLivedApart'), '1.30', '1.34'),
  decide('1.30', parentsFileSeparately, '1.31', '1.34'),
  decide('1.31', inParentsCustody, '1.32', '1.34'),
  decide('1.32', (a) => a.yes('parentsGaveOverHalfSupport'), '1.33', '1.34'),
  decide('1.33', (a) => a.yes('noncustodialHasRelease'),
    { to: '1.37', because: 'The noncustodial parent has the right to claim {dep} as a dependent.' }, '1.34'),
  decide('1.34', (a) => a.yes('depGaveOverHalfOwnSupport'),
    { to: '1.36', because: '{Dep} provided more than half of their own support.' }, '1.35'),
  jump('1.21', '1.39'),
  jump('1.23', '1.38'),
  jump('1.27', '1.54'),
  jump('1.28', '1.57'),
  result('1.35'),
  result('1.36'),
  result('1.37'),
  result('1.38', 'Chart 1 · Block A (Box 38)'),
];

const page3: ChartBox[] = [
  decide('1.39', noncustodialParent,
    '1.41', { to: '1.40', because: '{Dep} did not live with you for more than half the year, and you are not the noncustodial parent.' }),
  decide('1.41', (a) => a.yes('parentsSeparated'),
    '1.42', { to: '1.40', because: 'The parents were not divorced, separated or living apart, so the rules for children of separated parents do not apply.' }),
  decide('1.42', (a) => a.yes('parentsGaveHalfSupport'),
    '1.43', { to: '1.40', because: 'The parents did not provide at least half of {dep}\'s support.' }),
  decide('1.43', inParentsCustody,
    '1.44', { to: '1.40', because: '{Dep} was not in the parents\' custody for more than half the year.' }),
  decide('1.44', (a) => a.yes('decreeLetsYouClaim'), '1.46', '1.45'),
  decide('1.46', (a) => a.yes('decreeAfter2008'), '1.45', '1.47'),
  decide('1.47', (a) => a.yes('decreeBefore1985'), '1.48', '1.50'),
  decide('1.48', (a) => a.yes('gave600Support'), '1.50', '1.45'),
  decide('1.45', (a) => a.yes('hasForm8332'),
    '1.50', { to: '1.49', because: 'You do not have a Form 8332 or a decree that lets you claim {dep}.' }),
  decide('1.50', dependentFilesJointly,
    { to: '1.53', because: '{Dep} is filing a joint return.' }, '1.51'),
  decide('1.51', (a) => a.yes('tpCanBeClaimed'),
    { to: '1.53', because: 'Someone else can claim {you} as a dependent.' }, '1.52'),
  decide('1.54', (a) => a.yes('depGaveOverHalfOwnSupport'),
    { to: '1.56', because: '{Dep} provided more than half of their own support.' }, '1.55', 'Chart 1 · Block C (Box 54)'),
  decide('1.57', (a) => a.yes('depGaveOverHalfOwnSupport'),
    { to: '1.59', because: '{Dep} provided more than half of their own support.' }, '1.58', 'Chart 1 · Block D (Box 57)'),
  jump('1.40', '2.1'),
  result('1.49'),
  result('1.52'),
  result('1.53'),
  result('1.55'),
  result('1.56'),
  result('1.58'),
  result('1.59'),
];

export const CHART_1: readonly ChartBox[] = [...page1, ...page2, ...page3];
