# Qualifying Child or Relative Calculator

A web page that walks a Tax-Aide volunteer through the AARP Foundation Tax-Aide
**Qualifying Child or Relative Resource Tool** (rev. 2026-09) one question at a time,
then shows which of 11 tax benefits the dependent can qualify the taxpayer for: YES, NO or MAYBE,
with the reason behind every NO and MAYBE. The result prints on one page for the taxpayer.

When a grandparent lives with a parent and child, it can also ask one set of questions about all three, then
compare what each adult gets if they claim the child.

Nothing is stored: answers live in the page's memory and are gone when the tab closes.

## Use it

```
npm install
npm run dev        # http://localhost:5173
npm test           # every route through the charts, plus scenario tests
npm run build      # writes dist/index.html
```

`dist/index.html` is one self-contained file. Copy it to any web host (GitHub Pages, a school server)
or open it straight from a folder; it needs no server.
It is published at https://limeri.github.io/TaxAide/DependencyCalculator/ on every push to `main`.

`DC_ALL_TAXPAYERS=1 npm test` also answers the taxpayer questions every possible way (about 5 minutes).

## How it works

- `src/model` — the questions (`*Facts.ts`), definitions (`glossary.ts`), tax-year figures (`taxYear.ts`),
  and the answer store.
- `src/chart` — Charts 1 and 2 as tables, one entry per numbered box. Each kind of box
  (`DecisionBox`, `JumpBox`, `ResultBox`) decides its own next step.
- `src/benefits` — each result box's 11 benefits and the conditions on them (`resultTables.ts`).
- `src/interview` — `PathWalker` works out the next question or the result from the answers alone;
  `Interview` holds the answers and moves between the start, question and result states.
- `src/household` — the parent, child and grandparent questions. `HouseholdWalker` walks the same charts once per
  claim; `claimTranslations.ts` answers each chart question from the household's facts.
  `docs/multigeneration-design.md` explains the rules and test families.
- `src/ui` — the screens, pop-ups, print layout and the one error handler.

`docs/class-diagram.md` shows how the classes fit together.

## Version numbers

The version, such as `1.1.004 (8954a88)`, is at the bottom of the page and on every printout. Major and Minor
are set in `version.json`; the third number counts the commits since that version started, and the commit id
in brackets names the exact code. Each version is worked on
in a `version-1.1` style branch and released by merging it into `main`. See `docs/versioning.md`.

To support a new tax year, add its figures to `src/model/taxYear.ts`. When the PDF is revised,
change the boxes in `src/chart/chart1.ts` / `chart2.ts` and the results in `src/benefits/resultTables.ts`;
the tests check that every arrow and result still connects.
