import { Relationship } from '../model/choices';
import { dependentFilesJointly } from '../model/dependentMarriage';
import { fitsQualifyingRelativeList } from '../model/relationships';
import { livedAllYear, livedOverHalfYear } from '../model/residency';
import type { ChartBox } from './box';
import { decide, jump, result } from './boxBuilders';

/** Chart 2: Qualifying Relative (pages 4-5). Each entry matches the numbered box in the PDF. */

const TOO_MUCH_INCOME = { to: '2.12', because: '{Dep}\'s gross income was not under {threshold}.' };
const YOU_CAN_BE_CLAIMED = { to: '2.12', because: 'Someone else can claim {you} as a dependent.' };
const FILES_JOINTLY = { to: '2.12', because: '{Dep} is filing a joint return.' };

const page4: ChartBox[] = [
  decide('2.1', (a) => a.yes('qualifyingChildOfAnother'),
    { to: '2.2', because: '{Dep} is the qualifying child of another taxpayer.' }, '2.3'),
  decide('2.3', (a) => fitsQualifyingRelativeList(a.value('relationship')), '2.5', '2.4'),
  decide('2.4', (a) => livedAllYear(a.value('monthsWithYou')),
    '2.6', { to: '2.2', because: '{Dep} is not a close relative and did not live with you all year.' }),
  decide('2.5', (a) => a.yes('youGaveOverHalfSupport'), '2.8', '2.7'),
  decide('2.6', (a) => a.yes('youGaveOverHalfSupport'), '2.10', '2.7'),
  decide('2.7', (a) => a.yes('multipleSupportAgreement'),
    '2.10', { to: '2.9', because: 'You did not provide more than half of {dep}\'s support and have no multiple support agreement.' }),
  // Boxes 8, 11, 14, 16, 18: support from you, leading to box 22.
  decide('2.8', (a) => a.yes('incomeUnderLimit'), '2.16', '2.11'),
  decide('2.11', (a) => a.yes('disabled'), '2.14', TOO_MUCH_INCOME),
  decide('2.14', (a) => a.yes('incomeUnderLimitWithoutWorkshop'), '2.16', TOO_MUCH_INCOME),
  decide('2.16', (a) => a.yes('tpCanBeClaimed'), YOU_CAN_BE_CLAIMED, '2.18'),
  decide('2.18', dependentFilesJointly, FILES_JOINTLY, '2.20'),
  // Boxes 10, 13, 15, 17, 19: lived with you all year, or a multiple support agreement, leading to box 24.
  decide('2.10', (a) => a.yes('incomeUnderLimit'), '2.17', '2.13'),
  decide('2.13', (a) => a.yes('disabled'), '2.15', TOO_MUCH_INCOME),
  decide('2.15', (a) => a.yes('incomeUnderLimitWithoutWorkshop'), '2.17', TOO_MUCH_INCOME),
  decide('2.17', (a) => a.yes('tpCanBeClaimed'), YOU_CAN_BE_CLAIMED, '2.19'),
  decide('2.19', dependentFilesJointly, FILES_JOINTLY, '2.21'),
  jump('2.20', '2.22'),
  jump('2.21', '2.24'),
  result('2.2'),
  result('2.9'),
  result('2.12'),
];

const page5: ChartBox[] = [
  decide('2.22', (a) => livedOverHalfYear(a.value('monthsWithYou')), '2.25', '2.23'),
  decide('2.23', (a) => a.is('relationship', Relationship.parent),
    '2.25', { to: '2.24', because: '{Dep} did not live with you for more than half the year and is not your parent.' }),
  result('2.24'),
  result('2.25'),
];

export const CHART_2: readonly ChartBox[] = [...page4, ...page5];
