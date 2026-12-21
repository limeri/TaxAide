import { RESULT_TABLES } from '../src/benefits/resultTables';
import { ResultBox } from '../src/chart/box';
import { Chart, QUALIFYING_CHART } from '../src/chart/chart';

describe('chart tables', () => {
  it('has no arrow pointing at a missing box', () => {
    expect(QUALIFYING_CHART.brokenArrows()).toEqual([]);
  });

  it('can reach every box from Chart 1, box 1', () => {
    const reached = new Set<string>();
    const visit = (id: string) => {
      if (reached.has(id)) return;
      reached.add(id);
      QUALIFYING_CHART.box(id).targets().forEach(visit);
    };
    visit(Chart.START);
    expect(QUALIFYING_CHART.all().map((b) => b.id).filter((id) => !reached.has(id))).toEqual([]);
  });

  it('has a benefit table for every result box, and no table without a box', () => {
    const resultIds = QUALIFYING_CHART.all().filter((b) => b instanceof ResultBox).map((b) => b.id).sort();
    expect(Object.keys(RESULT_TABLES).sort()).toEqual(resultIds);
  });

  it('includes every numbered box of both charts', () => {
    const ids = new Set(QUALIFYING_CHART.all().map((b) => b.id));
    const expected = [
      ...Array.from({ length: 59 }, (_, i) => `1.${i + 1}`),
      ...Array.from({ length: 25 }, (_, i) => `2.${i + 1}`),
    ];
    expect(expected.filter((id) => !ids.has(id))).toEqual([]);
  });
});
