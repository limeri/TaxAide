# Comparison with the Colorado Dependent Qualification Calculator

Cases run through the Colorado Tax-Aide calculator (v9.01, 12/9/2025, tax year 2026) on 12/21/2026 and through
this calculator. The matching cases are tests in `tests/scenarios.test.ts`.

| Case | Result |
|---|---|
| Colorado's default: married filing jointly, son aged 1-12, lived together all year | Same on all 11 benefits |
| Same, but taxpayer not married | Same, except **QSS** (see 1) |
| Same, child 17 | Same: no care credit, no CTC, ODC instead |
| Same, child 13 | Differs on **child care** (see 2) |
| Taxpayer's parent, lived together all year, taxpayer gave over half the support, income under the limit | Same on all 11 benefits |

## Differences to decide

1. **QSS for an unmarried taxpayer.** Colorado shows QSS **YES** with a note that QSS needs a spouse who died in the
   last two years. This calculator asks that question, so it shows **NO** when the spouse did not die recently.
2. **Child care for a 13-year-old.** Colorado shows **YES**. This calculator shows **MAYBE**, because only care before
   the child's 13th birthday counts (unless the child is not able to care for themselves).
