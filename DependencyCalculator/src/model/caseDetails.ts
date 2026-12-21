/** What the first screen collects: the tax year and the names shown on screen and on the printout. */
export interface CaseDetails {
  readonly taxYear: number;
  readonly taxpayerName: string;
  readonly dependentName: string;
}
