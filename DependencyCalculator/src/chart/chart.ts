import type { BoxId, ChartBox } from './box';
import { result } from './boxBuilders';
import { CHART_1 } from './chart1';
import { CHART_2 } from './chart2';

/** Raised when the chart tables point at a box that doesn't exist: a programming mistake, not a user one. */
export class ChartError extends Error {}

/** Both charts together, plus the extra stop for a spouse; looks boxes up by id. */
export class Chart {
  static readonly START: BoxId = '1.1';
  private readonly boxes = new Map<BoxId, ChartBox>();

  constructor(boxes: readonly ChartBox[]) {
    for (const box of boxes) this.add(box);
  }

  box(id: BoxId): ChartBox {
    const box = this.boxes.get(id);
    if (!box) throw new ChartError(`The chart has no box "${id}". Check the box tables in src/chart.`);
    return box;
  }

  all(): readonly ChartBox[] {
    return [...this.boxes.values()];
  }

  /** Lists every arrow that points at a missing box; empty means the chart is complete. */
  brokenArrows(): string[] {
    return this.all().flatMap((box) =>
      box.targets().filter((to) => !this.boxes.has(to)).map((to) => `${box.id} -> ${to}`),
    );
  }

  private add(box: ChartBox): void {
    if (this.boxes.has(box.id)) throw new ChartError(`Box "${box.id}" is listed twice in the chart tables.`);
    this.boxes.set(box.id, box);
  }
}

export const SPOUSE_RESULT: BoxId = 'spouse';

export const QUALIFYING_CHART = new Chart([...CHART_1, ...CHART_2, result(SPOUSE_RESULT, 'Spouse')]);
