/** The figures in the calculator that change from one tax year to the next. */
export interface TaxYearFigures {
  readonly year: number;
  /** Gross income must be under this for someone to be a qualifying relative. */
  readonly relativeIncomeLimit: number;
}

const FIGURES: readonly TaxYearFigures[] = [
  { year: 2025, relativeIncomeLimit: 5200 },
  { year: 2026, relativeIncomeLimit: 5300 },
];

export const SUPPORTED_TAX_YEARS: readonly number[] = FIGURES.map((f) => f.year);
export const DEFAULT_TAX_YEAR = 2026;

/** Looks up one tax year's figures; add a row to FIGURES to support a new year. */
export function figuresFor(year: number): TaxYearFigures {
  const figures = FIGURES.find((f) => f.year === year);
  if (!figures) {
    throw new Error(
      `Tax year ${year} is not supported. Choose one of ${SUPPORTED_TAX_YEARS.join(', ')}, ` +
        'or add that year to src/model/taxYear.ts.',
    );
  }
  return figures;
}
