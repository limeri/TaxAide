# Multigenerational households: design

Status: built on the `multigeneration` branch (`src/household`).

## The problem

A child lives with a parent and a grandparent. Either adult may be able to claim the child, and the grandparent may
be able to claim the parent. The calculator looks at one taxpayer at a time, so a volunteer has to run it once per
adult, repeat most answers, and already know things the family came in to find out ("Can anyone else claim you?",
"Did the person who wins the tiebreaker agree?").

## The goal

Ask about the household once, then show who can claim the child, and what each adult gets under each choice, side by side.

- The resource tool's charts stay the authority. This design runs them once per adult; it adds no second set of rules.
- Nothing is stored, as now.
- It shows which benefits each adult can get. It does not work out dollar amounts or say which choice is best.

## The approach: start with the middle

| Step | Question to settle | Why it comes here |
|---|---|---|
| 1. The parent | Can the grandparent claim the parent? How does the parent file? | A parent who can be claimed can't claim the child as a dependent. |
| 2. The child | Age, months with each adult, own support | Decides which adults are still in the running, before AGI or agreements matter. |
| 3. The parent's claim | What does the parent get by claiming the child? | The parent has first right. |
| 4. The grandparent's claim | Could the grandparent claim the child instead? What would they get? | Needs the parent's agreement and a higher AGI than every parent who could claim the child. |
| 5. The other parent | Does the time lived together, or a Form 8332, let them claim the child? | Asked only when it could matter. |

```mermaid
flowchart TD
  A[Parent: age, filing, support, income] --> B{Can the grandparent<br/>claim the parent?}
  B -->|Yes| C[Parent can't claim the child as a dependent;<br/>may still get EIC]
  B -->|No| D[Parent can claim]
  C --> E[Child: age, months with each adult, own support]
  D --> E
  E --> F{With the grandparent<br/>over half the year?}
  F -->|No| G[Grandparent is out]
  F -->|Yes| H{Grandparent's AGI higher<br/>than each parent's?}
  H -->|No| G
  H -->|Yes| I[Grandparent can claim if the parent agrees]
  G --> J[Other parent: months, separation, Form 8332]
  I --> J
  J --> K[Show the choices side by side]
```

If the parent does not have to file, or files only to get back withheld tax, the child is not the parent's qualifying
child for this purpose. The AGI and agreement steps are then skipped for the grandparent.

## What is asked

Questions still come one at a time, and only when a chart needs them. Each is asked once for the household.

**Everyone**
- Is everyone a U.S. citizen with a Social Security number valid for employment? *Yes skips the separate questions for each person.*
- Who paid more than half the cost of keeping up the home: the parent, the grandparent, or neither?
- Does each adult have to file a return?

**The parent**
- Married? If so: filing jointly? Apart from the spouse for all of the last six months? If not apart: is there a
  written separation agreement or decree, and were they living apart at year end?
- Age; full-time student (19 to 23); permanently and totally disabled
- Months lived with the grandparent
- Did the parent provide over half of their own support? If not, did the grandparent?
- Was the parent's gross income under the limit?

**The child**
- Age; months with the parent, the grandparent and the other parent
- Did the child provide over half of their own support?
- The existing follow-ups (care, student, disability), when a result needs them

**The grandparent**
- Married, and filing jointly? A couple filing jointly counts as one claimant.
- Can anyone claim the grandparent as a dependent?
- Is the grandparent's AGI higher than each parent's?

**The other parent**, only if the parents don't file jointly
- Did they and the parent live apart for the last six months, or are they divorced or legally separated?
- If so: did the parents provide over half the child's support? If so: is there a signed Form 8332 or a qualifying decree?

### No longer asked

| Today's question | How it is settled instead |
|---|---|
| Can anyone else claim the parent? | From step 1 |
| Could the child be someone else's qualifying child? | From the months with each adult |
| Is another claimant a parent? | From who is in the household |
| Did the tiebreaker winner agree? Did you let someone else claim? | Not asked: each choice on the results page assumes one answer |

## The results page

One column per choice, built from the 11 benefits as now. For Alicia, Rosa and Carlos:

| | Rosa claims Carlos | Rosa lets Alicia claim Carlos |
|---|---|---|
| **Rosa files** | Single | Single |
| **Alicia files** | Single | Head of household |
| **Child tax credit** | Rosa | Alicia |
| **EIC** | Rosa | Alicia |
| **Child care credit** | Rosa | Alicia |
| *...the other benefits* | | |

- Each cell names who gets the benefit, or **Nobody**. Pressing it shows each adult's YES / NO / MAYBE, the reason and the PDF box, as now.
- A choice that isn't allowed is still listed, with the reason (for example, "Olivia can't claim Grace: Grace lived with her for 6 months or less").
- If nobody can claim the child as a dependent, the page says so at the top.
- The grandparent's own result for the parent is shown above the choices, since it is the same in each of them.
- The other parent gets one line, not a column: whether they can claim the child, and on what condition. They are
  usually not present, and a full column would mean asking all of their tax questions.
- A valid Form 8332 takes the dependency and child tax credit out of every column. The columns then show who uses
  what stays in the home: head of household, EIC and the child care credit.

Notes shown only when they apply:

- **EIC:** when it is YES in more than one column: "EIC gets smaller as income rises, so the amounts may be very different. Prepare the returns both ways."
- **Filing separately:** a joint return may allow more credits; if one spouse itemizes, the other can't take the
  standard deduction; community property states may split income.

## How it fits the code

Each claim is an ordinary chart walk with a taxpayer and a dependent:

| Walk | Taxpayer | Dependent | Runs |
|---|---|---|---|
| A | Grandparent | Parent | Once |
| B | Parent | Child | Once per choice |
| C | Grandparent | Child | Once per choice |
| D | Other parent | Child | Once, for the one-line result |

Walk A runs first because its result answers "Can anyone else claim you?" for walk B.

**The key idea:** the charts ask for facts such as `monthsWithYou`. A small translator for each walk answers them from
the household's facts ("months the child lived with the grandparent"). When the household fact is missing, that is the
next question. The chart tables, benefit conditions and `NeedsAnswer` signal are used as they are.

| New piece | Purpose |
|---|---|
| `AnswerSource` (interface) | What `AnswerReader` and `PathWalker` need to read answers. `Answers` already fits it. |
| `HOUSEHOLD_FACTS` (data) | The household questions. |
| `ClaimAnswers` | An `AnswerSource` for one walk and one choice: translates chart facts to household facts. |
| `claimTranslations` (data) | One translation table per walk. |
| `HouseholdWalker` | Runs the walks in order; returns the next question or the finished choices. |
| `filingStatus` | Works out an adult's filing status from their marriage answers and benefit results. |
| `HouseholdResultState`, `householdResultScreen` | The side-by-side page and its printout. |

`Interview` keeps Back, Change and the answer list, and is given whichever walker fits. The start screen offers
**One taxpayer** (today's calculator, unchanged) or **Parent, child and grandparent**.

## Two rules worth knowing

**EIC for a student parent.** A parent can't claim EIC if they are someone else's qualifying child, and for EIC that test
ignores who provided support (Pub 596, rule 10). So a parent under 19, or under 24 and a full-time student, who lived
with the grandparent for over half the year can't get EIC even when self-supporting, if the grandparent has to file.
A married parent is affected only if the grandparent can claim them. Fixed in the one-taxpayer calculator in version 1.1 too.

**Separated parents and box 29.** Box 41 counts parents with a written separation agreement as separated; box 29 leaves them
out. Read literally, two people could both claim the child when a Form 8332 was signed. The household questions use box 41's
wording for both, as the tax law does. The one-taxpayer calculator still follows box 29 as printed.

## Test families

"Charts" means the expected answer was confirmed by running the one-taxpayer calculator once per adult. All nine are in
`tests/householdFamilies.test.ts`.

| # | Family | Expected | Checked |
|---|---|---|---|
| 1 | Alicia, Rosa (22, not a student, self-supporting), Carlos (3). Alicia pays for the home. | Either can claim. Only Alicia could be HOH. | Charts |
| 2 | Olivia, Jill (separated May 2025), Grace (5) | Either can claim. Jill files MFS and can get EIC. Care credit only through Olivia. | Charts |
| 3 | Same, separated and moved in September 2026, no agreement | Olivia is out. Jill or the father can claim. No EIC, HOH or care credit for anyone. | Charts |
| 4 | Same, separated April 2026, Grace is 14 | Either can claim; the father can't. No care credit. | Charts |
| 5 | Family 2, father has a valid Form 8332, parents gave over half the support | Father gets the dependency and CTC. EIC stays with Jill or Olivia; HOH and care credit only Olivia. | Charts |
| 6 | Student parent (20), not self-supporting, AGI above the grandparent's | Grandparent claims the parent. **Nobody** claims the child as a dependent. | Charts |
| 7 | Parent (25) with income under the limit, supported by the grandparent | Grandparent claims the parent, and the child if the parent agrees. Otherwise nobody claims the child as a dependent, but the parent can still get EIC. | Charts |
| 8 | Parent who does not have to file | Grandparent claims the child with no AGI or agreement test. | Charts |
| 9 | Family 1, but Rosa is a full-time student | Rosa can claim Carlos and get CTC, but not EIC. | By hand |

`tests/householdRules.test.ts` also answers the questions at random for 20,000 households, and checks that every chart
question is covered, both adults never get the same benefit for the child, a parent who is a dependent never claims the
child as one, and the dependency is never given twice when there is a Form 8332.

## Not in the first version

Use the one-taxpayer calculator for these:

- Stepchildren, foster children and children being adopted
- Aunts, uncles, adult siblings or unrelated partners who could also claim the child
- A parent who supports the grandparent and wants to claim them
- Several children on one results page (they can be checked one after another, keeping the adults' answers)

## Decisions made

1. **Other parent:** one line, not a full column.
2. **EIC:** a warning that amounts may differ, not estimates.
3. **Starting point:** a choice on the start screen.
