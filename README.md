# Tax-Aide Tools

Small, self-contained web tools for AARP Foundation Tax-Aide volunteers. Each tool is its own folder with its
own build, and each builds to a single HTML file that works on any web host or straight from a folder. None of
them stores data.

| Tool | What it does |
|------|--------------|
| [DependencyCalculator](DependencyCalculator/) | Walks the Qualifying Child or Relative Resource Tool one question at a time and shows which of 11 tax benefits a dependent qualifies the taxpayer for. |

The tools are published at https://limeri.github.io/TaxAide/ by the workflow in
`.github/workflows/pages.yml`, which tests and builds each tool on every push to `main`. An index page for
choosing a tool will come later, so the suite can be released together; until then the address opens the
calculator.

The Tax-Aide resource PDFs the tools follow are for Tax-Aide volunteers only and are not in this repository.
