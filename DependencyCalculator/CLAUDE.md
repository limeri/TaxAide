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
- **Errors.**
  - Say what went wrong and how to recover, and keep a traceback for debugging.
  - Handle errors the same way everywhere, through one central handler (`src/ui/errorReporter.ts`),
    and don't leave errors unhandled.
  - Only the UI and logic layers surface errors to the user. Lower layers throw errors with a clear message.

## Commands

```
npm run dev      # dev server on http://localhost:5173
npm test         # all tests (about a minute)
npm run build    # typecheck + dist/index.html
```
