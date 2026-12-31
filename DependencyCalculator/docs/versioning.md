# Version numbers

The calculator's version has the form **Major.Minor.Change**, for example `1.1.004`.
It shows at the bottom of the page, so it is also on every printout.

- **Major** and **Minor** are set by hand in `version.json`: `{ "major": 1, "minor": 1 }`.
- **Change** counts the commits to the `DependencyCalculator` folder since `version.json` last changed,
  written with three digits. The commit that starts a version is `.000`, and each later commit adds one.
  It is worked out from Git each time the page is built (`versionNumber.ts`), so there is no file to update.
- The dev server shows the number of the latest commit with "(dev)" after it, because its page may hold
  changes that aren't committed yet.
- A copy with no Git history, such as one downloaded as a zip, shows only `1.1`.
  The publish workflow fetches the whole history so the number is always there on the live site.

The page isn't compiled into a program, so a count of builds, as LimeriCards uses, would mean little:
every save on the dev server rebuilds the page. A count of commits instead tells you which change of the
code a page, or a printout someone brings in, came from. To find that commit, list the folder's history
since the version started: the change number is its position in that list.

## Branches and releases

The same plan as LimeriCards:

1. **Start a new version** (for example 1.2): create a branch off `main` named `version-1.2`, and change
   `minor` in `version.json` to `2` (`major` too, for a new major version). Committing that change
   starts the count again at `.000`.
2. **Work on the branch.** Pushing it to GitHub doesn't change the live site.
3. **Release it:** merge the branch into `main` and push. The workflow tests the calculator and
   publishes it to https://limeri.github.io/TaxAide/DependencyCalculator/. Then tag the release
   `v1.2` and push the tag.

Each tool in the suite has its own `version.json` and counts only the commits to its own folder.
