# CLAUDE.md

Guidance for Claude Code in this repository. See README.md for what the app is and how it is laid out.

## Ground rules

- A static web page: TypeScript built with Vite into one self-contained `dist/index.html`. No server, no framework,
  and **no stored data** (no cookies, local storage or network calls).
- The resource tool PDF is the authority. It is kept in `docs/` locally but is not committed (it is for Tax-Aide volunteers only). Every chart box keeps its PDF number (`"1.16"` = Chart 1, box 16), and the
  screen shows it so volunteers can follow along on paper. Question and definition text is plain-language
  rewording, not a copy of the PDF.
- Questions come one at a time: taxpayer questions first (kept for the next dependent), then the chart path,
  then only the follow-up questions the result box needs.
- Parent, child and grandparent households start with the middle generation (the parent), and run the same charts
  once per adult. Don't add a second set of rules; translate household facts into chart answers (`src/household`).
- The results page always lists the same 11 benefits, each YES / NO / MAYBE, with a reason for anything not YES.

## Coding guidelines

The user's guidelines for all code here (carried over from their LimeriCards project). They're red flags to make
you rethink a design, not hard rules:

- **Specific purpose.** Every class and method should have a specific purpose you can state in one sentence.
  Be suspicious of a class that collects unrelated helpers, like a Utils or Common grab-bag.
- **Size.** Rethink methods longer than 10-15 lines of code or one screen, and classes with more than 10 methods.
  Comments don't count. A simple dispatcher, factory or data table can run longer.
- **Conditionals high, helpers flat.** Design top-down: public, high-level methods make the decisions, and their
  helpers do one simple job with little or no branching. Use patterns such as Strategy, State, Factory, or an
  ordered list of small rules to isolate big decisions.
- **Documentation.** Every class, interface and module starts with a doc comment saying what it is. Every method
  and function, private ones included, has a TSDoc comment giving:
  - its purpose, in a sentence;
  - each input (`@param`);
  - its output (`@returns`), unless it returns nothing;
  - each error it can throw (`@throws`), including the `NeedsAnswer` signal when it reads an answer that may not
    be given yet. Leave `@throws` out only when nothing can be thrown.

  Trivial methods, such as getters and setters that only read, store or pass on a value, need no doc comment.
  A function that follows a documented contract, such as a benefit `Condition` (`src/benefits/check.ts`), states
  only its purpose; the contract gives its input, output and errors.
  Data tables (questions, glossary, chart boxes, result tables) need only the comment at the top.
- **Errors.**
  - Say what went wrong and how to recover, and keep a traceback for debugging.
  - Handle errors the same way everywhere, through one central handler (`src/ui/errorReporter.ts`),
    and don't leave errors unhandled.
  - Only the UI and logic layers surface errors to the user. Lower layers throw errors with a clear message.

## Version and diagram

- Work happens on the current `version-X.Y` branch; `main` is what is published. Major.Minor is in `version.json`
  and the third number is the count of commits since it changed (`versionNumber.ts`, `docs/versioning.md`).
- When classes, interfaces or how they connect change, update `docs/class-diagram.md` to match.

## Commands

```
npm run dev      # dev server on http://localhost:5173
npm test         # all tests (about a minute)
npm run build    # typecheck + dist/index.html
```
