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

  /**
   * Builds the chart from its box tables.
   * @param boxes - Every box of both charts.
   * @throws {ChartError} When a box id is listed twice.
   */
  constructor(boxes: readonly ChartBox[]) {
    for (const box of boxes) this.add(box);
  }

  /**
   * Looks a box up by id.
   * @param id - The box id, such as "1.16".
   * @returns The box.
   * @throws {ChartError} When no box has that id.
   */
  box(id: BoxId): ChartBox {
    const box = this.boxes.get(id);
    if (!box) throw new ChartError(`The chart has no box "${id}". Check the box tables in src/chart.`);
    return box;
  }

  all(): readonly ChartBox[] {
    return [...this.boxes.values()];
  }

  /**
   * Lists every arrow that points at a missing box, for the chart tests.
   * @returns Each broken arrow as "from -> to"; empty means the chart is complete.
   */
  brokenArrows(): string[] {
    return this.all().flatMap((box) =>
      box.targets().filter((to) => !this.boxes.has(to)).map((to) => `${box.id} -> ${to}`),
    );
  }

  /**
   * Adds one box to the lookup.
   * @param box - The box to add.
   * @throws {ChartError} When a box with the same id is already there.
   */
  private add(box: ChartBox): void {
    if (this.boxes.has(box.id)) throw new ChartError(`Box "${box.id}" is listed twice in the chart tables.`);
    this.boxes.set(box.id, box);
  }
}

/** The extra result box for a spouse, who is never a dependent. */
export const SPOUSE_RESULT: BoxId = 'spouse';

/** Charts 1 and 2 and the spouse stop, ready to walk. */
export const QUALIFYING_CHART = new Chart([...CHART_1, ...CHART_2, result(SPOUSE_RESULT, 'Spouse')]);
