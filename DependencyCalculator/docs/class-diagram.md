# Class diagram

How the calculator's code fits together. GitHub draws the diagrams below from their Mermaid text.

The code is in five layers, each using only the ones under it:

| Layer | Folder | What it does |
|---|---|---|
| UI | `src/ui` | Draws the screens, pop-ups and printout, and reports errors. |
| Household | `src/household` | The same for a parent, child and grandparent, walking the charts once per claim. |
| Interview | `src/interview` | Holds one visit's answers and works out the next question or the result. |
| Chart and benefits | `src/chart`, `src/benefits` | The two charts' boxes, and the 11 benefits at each result box. |
| Model | `src/model` | The questions, answers, definitions and tax-year figures. |

Classes are shown with their public methods. A box marked `<<module>>` is a file of plain functions,
and `<<data>>` is a table of data; both are shown where other classes depend on them.
Trivial getters are left out.

## Overview

```mermaid
classDiagram
  direction LR
  class App
  class Interview
  class InterviewState {
    <<union>>
  }
  class PathWalker
  class Chart
  class ChartBox {
    <<interface>>
  }
  class Answers
  class AnswerReader
  class verdicts {
    <<module>>
  }
  class ResultTable {
    <<interface>>
  }

  App *-- Interview
  Interview *-- Answers
  Interview --> InterviewState : current
  Interview --> PathWalker
  PathWalker --> Chart
  Chart o-- ChartBox
  PathWalker ..> AnswerReader : creates
  AnswerReader --> Answers : reads
  PathWalker ..> verdicts : judges benefits
  verdicts ..> ResultTable
```

## Interview and its states

`Interview` is in one of three states (the State pattern): the start screen, a question, or a result.
After every answer, `PathWalker` walks the charts again from the top and returns a `Walk`: either the next
question (`AskWalk`) or the finished result (`DoneWalk`).

```mermaid
classDiagram
  class Interview {
    -CaseDetails details
    -Answers answers
    -FactId[] history
    -Map~FactId,string~ earlier
    -InterviewState current
    +InterviewState state
    +CaseDetails caseDetails
    +boolean filingJointly
    +answerFor(fact) string
    +begin(details)
    +answer(value)
    +back()
    +change(fact)
    +startOver()
    +nextDependent()
    -takeBack(fact)
    -advance()
  }
  class InterviewState {
    <<union>>
    StartState, QuestionState or ResultState
  }
  class StartState {
    +kind = 'start'
  }
  class QuestionState {
    +kind = 'question'
    +AskWalk walk
    +string previousAnswer
  }
  class ResultState {
    +kind = 'result'
    +DoneWalk walk
  }
  class PathWalker {
    -Chart chart
    +walk(answers) Walk
    -followChart(reader, path) ChartStop
  }
  class taxpayerSteps {
    <<module>>
    +nextTaxpayerQuestion(answers) FactId
    +taxpayerFactsUsed(answers) FactId[]
  }
  class Walk {
    <<union>>
    AskWalk or DoneWalk
  }
  class AskWalk {
    <<interface>>
    +kind = 'ask'
    +FactId fact
    +QuestionContext context
    +PathStep[] path
    +AnswerList answers
  }
  class DoneWalk {
    <<interface>>
    +kind = 'done'
    +BoxId resultId
    +string resultLabel
    +BenefitVerdict[] verdicts
    +PathStep[] path
    +AnswerList answers
  }
  class QuestionContext {
    <<interface>>
    +section: taxpayer, chart or followUp
    +string label
  }
  class PathStep {
    <<interface>>
    +BoxId boxId
    +string label
    +boolean answer
    +string because
  }
  class AnswerList {
    <<interface>>
    +FactId[] listed
    +FactId[] used
    +Map~FactId,string~ inferred
  }

  Interview --> InterviewState
  InterviewState <|.. StartState
  InterviewState <|.. QuestionState
  InterviewState <|.. ResultState
  Interview --> PathWalker
  PathWalker ..> taxpayerSteps
  PathWalker ..> Walk : returns
  Walk <|.. AskWalk
  Walk <|.. DoneWalk
  QuestionState --> AskWalk
  ResultState --> DoneWalk
  AskWalk --> QuestionContext
  AskWalk --> PathStep
  AskWalk --> AnswerList
  DoneWalk --> PathStep
  DoneWalk --> AnswerList
```

## The charts

Each numbered box of the resource tool is one `ChartBox`, and each kind of box decides its own next step
(the State pattern again). `chart1.ts` and `chart2.ts` list the boxes, made with the builder functions.

```mermaid
classDiagram
  class ChartBox {
    <<interface>>
    +BoxId id
    +string label
    +step(answers) Step
    +targets() BoxId[]
  }
  class DecisionBox {
    -test(answers) boolean
    -Branch yes
    -Branch no
    +step(answers) Step
    +targets() BoxId[]
  }
  class JumpBox {
    -BoxId to
    +step() Step
    +targets() BoxId[]
  }
  class ResultBox {
    +step() Step
    +targets() BoxId[]
  }
  class Branch {
    <<interface>>
    +BoxId to
    +string because
  }
  class Step {
    <<union>>
    go: to, answer, because
    finish: result
  }
  class Chart {
    +START = '1.1'
    -Map~BoxId,ChartBox~ boxes
    +box(id) ChartBox
    +all() ChartBox[]
    +brokenArrows() string[]
    -add(box)
  }
  class ChartError
  class Error
  class boxBuilders {
    <<module>>
    +boxLabel(id) string
    +decide(id, test, yes, no) DecisionBox
    +jump(id, to) JumpBox
    +result(id, label) ResultBox
  }
  class CHART_1 {
    <<data>>
  }
  class CHART_2 {
    <<data>>
  }

  ChartBox <|.. DecisionBox
  ChartBox <|.. JumpBox
  ChartBox <|.. ResultBox
  DecisionBox --> "2" Branch
  ChartBox ..> Step : returns
  Chart o-- "*" ChartBox
  Chart ..> ChartError : throws
  Error <|-- ChartError
  CHART_1 ..> boxBuilders
  CHART_2 ..> boxBuilders
  Chart ..> CHART_1 : QUALIFYING_CHART
  Chart ..> CHART_2 : QUALIFYING_CHART
```

## Answers and questions

`Answers` stores what the person said. A new `AnswerReader` reads it for each walk, records which facts
the walk used and which it worked out, and throws `NeedsAnswer` when a test needs an answer not given yet:
that is how the walk finds the next question. The questions themselves are data tables of `FactDefinition`.

```mermaid
classDiagram
  class AnswerSource {
    <<interface>>
    +has(id) boolean
    +valueOf(id) string
    +isOverridden(id) boolean
  }
  class Answers {
    -Map~FactId,string~ values
    -Set~FactId~ overrides
    +has(id) boolean
    +valueOf(id) string
    +set(id, value)
    +remove(id)
    +override(id)
    +isOverridden(id) boolean
    +keepTaxpayerAnswers()
    +clear()
  }
  class AnswerReader {
    -Answers answers
    -FactId[] factsUsed
    -Map~FactId,string~ workedOut
    +value(id) string
    +known(id) string
    +yes(id) boolean
    +is(id, choice) boolean
    +infer(id, value) string
    +inferYes(id, yes) boolean
    +listed() FactId[]
    +used() FactId[]
    +inferred() Map~FactId,string~
  }
  class NeedsAnswer {
    +FactId factId
  }
  class inferredAnswers {
    <<module>>
    +filesJointly(a) boolean
    +monthsWithYou(a) string
    +youAreParent(a) boolean
    +olderThanYou(a) boolean
    +dependentMarried(a) boolean
    and the other worked-out answers
  }
  class tiebreaker {
    <<module>>
    +winsTiebreaker(a) boolean
  }
  class FACT_CATALOG {
    <<data>>
    TAXPAYER_FACTS
    DEPENDENT_FACTS
    FOLLOW_UP_FACTS
    +factDefinition(id) FactDefinition
  }
  class FactDefinition {
    <<interface>>
    +about: taxpayer or dependent
    +string summary
    +string prompt
    +string[] details
    +AnswerOption[] options
    +TermId[] terms
    +boolean birthDateHelper
  }
  class AnswerOption {
    <<interface>>
    +string value
    +string label
  }
  class GLOSSARY {
    <<data>>
    +allTermIds() TermId[]
  }
  class Definition {
    <<interface>>
    +string term
    +string[] text
  }
  class CaseDetails {
    <<interface>>
    +number taxYear
    +string taxpayerName
    +string dependentName
  }
  class TaxYearFigures {
    <<interface>>
    +number year
    +number relativeIncomeLimit
  }
  class text {
    <<module>>
    +fillText(template, details, filingJointly) string
  }

  AnswerSource <|.. Answers
  AnswerReader --> AnswerSource : reads
  AnswerReader ..> NeedsAnswer : throws
  inferredAnswers ..> AnswerReader
  tiebreaker ..> AnswerReader
  FACT_CATALOG o-- FactDefinition
  FactDefinition o-- AnswerOption
  FactDefinition ..> GLOSSARY : terms
  GLOSSARY o-- Definition
  text ..> CaseDetails
  text ..> TaxYearFigures
```

## Households

For a parent, child and grandparent, `HouseholdWalker` walks the charts once per claim. Each walk reads a
`ClaimAnswers`, which translates chart questions into household facts. A fact not given yet throws
`NeedsHouseholdAnswer`, and becomes the next question.

```mermaid
classDiagram
  class HouseholdInterview {
    -Map~HouseholdFactId,string~ answers
    -HouseholdFactId[] history
    +HouseholdState state
    +HouseholdDetails details
    +begin(details)
    +answer(value)
    +back()
    +change(fact)
    +startOver(taxYear)
    +nextChild()
  }
  class HouseholdWalker {
    -PathWalker charts
    +walk(answers) HouseholdWalk
  }
  class HouseholdWalk {
    <<union>>
    HouseholdAsk or HouseholdDone
  }
  class HouseholdDone {
    <<interface>>
    +DoneWalk parentAsDependent
    +Choice[] choices
    +RuledOut[] ruledOut
    +OtherParentResult otherParent
  }
  class Choice {
    <<interface>>
    +Adult claimant
    +Claimant[] needsAgreementFrom
    +AdultResult parent
    +AdultResult grandparent
  }
  class AnswerSource {
    <<interface>>
  }
  class ClaimAnswers {
    +has(id) boolean
    +valueOf(id) string
    +isOverridden(id) boolean
  }
  class claimTranslations {
    <<data>>
    one ClaimTable per claim
  }
  class householdRules {
    <<module>>
    what the household's answers settle
  }
  class HouseholdReader {
    +value(id) string
    +yes(id) boolean
    +used() HouseholdFactId[]
  }
  class NeedsHouseholdAnswer {
    +HouseholdFactId factId
  }
  class HOUSEHOLD_FACTS {
    <<data>>
  }

  HouseholdInterview --> HouseholdWalker
  HouseholdWalker --> PathWalker
  HouseholdWalker ..> HouseholdWalk : returns
  HouseholdWalk <|.. HouseholdDone
  HouseholdDone o-- Choice
  HouseholdWalker ..> ClaimAnswers : one per claim
  AnswerSource <|.. ClaimAnswers
  ClaimAnswers --> claimTranslations
  ClaimAnswers --> HouseholdReader
  claimTranslations ..> householdRules
  householdRules ..> HouseholdReader
  HouseholdReader ..> NeedsHouseholdAnswer : throws
  HouseholdInterview ..> HOUSEHOLD_FACTS
```

## Benefits

Each result box has a `ResultTable` giving, for each of the 11 benefits, the conditions it must pass.
`judgeBenefits` runs them: a missing benefit is NO, one whose conditions all pass is YES, and any fail or
maybe gives NO or MAYBE with its reason.

```mermaid
classDiagram
  class verdicts {
    <<module>>
    +resultTable(resultId) ResultTable
    +judgeBenefits(resultId, resultLabel, answers) BenefitVerdict[]
  }
  class RESULT_TABLES {
    <<data>>
    one ResultTable per result box
  }
  class ResultTable {
    <<interface>>
    +string headline
    +rules: BenefitId to Condition[]
  }
  class Condition {
    <<function type>>
    takes an AnswerReader, returns a Check
  }
  class Check {
    <<union>>
    pass
    fail or maybe, with why
  }
  class check {
    <<module>>
    +PASS
    +fail(why) Check
    +maybe(why) Check
    +never(why) Condition
    +requireYes(id, why) Condition
    +requireNo(id, why) Condition
    +allPass(conditions, answers) boolean
  }
  class dependentConditions {
    <<module>>
    Conditions on the dependent
  }
  class filingConditions {
    <<module>>
    Conditions on the taxpayer's filing
  }
  class BenefitVerdict {
    <<interface>>
    +BenefitId benefit
    +verdict: yes, no or maybe
    +string[] reasons
  }
  class BENEFITS {
    <<data>>
    the 11 benefits in order
    +benefitLabel(id) string
  }
  class OTHER_REQUIREMENTS {
    <<data>>
    what else each benefit needs
  }

  verdicts ..> RESULT_TABLES
  RESULT_TABLES o-- ResultTable
  ResultTable o-- Condition
  Condition ..> Check : returns
  dependentConditions ..> check
  filingConditions ..> check
  ResultTable ..> dependentConditions
  ResultTable ..> filingConditions
  verdicts ..> BenefitVerdict : returns
  verdicts ..> BENEFITS
  BenefitVerdict ..> BENEFITS
```

## The page

`App` lays the page out once and redraws after every action. Each screen is a function that builds its
elements from its state and the `ScreenTools`. Every button's action goes through `ErrorReporter`, the one
place errors reach the person.

```mermaid
classDiagram
  class App {
    -Interview interview
    -HouseholdView household
    -ErrorReporter errors
    -Popup popup
    -DefinitionsView definitions
    +start()
    -render()
    -tools() ScreenTools
    -fill(text) string
    -actions() InterviewActions
    -beforePrint()
    -afterPrint()
    -shortcut(event)
    -header() HTMLElement
    -footer() HTMLElement
  }
  class ErrorReporter {
    -HTMLElement banner
    +install()
    +guard(handler) handler
    +report(error)
    +clear()
  }
  class Popup {
    -HTMLDialogElement dialog
    +show(title, content)
  }
  class DefinitionsView {
    -Popup popup
    -fill(text) string
    +termButtons(terms) HTMLElement
    +showTerm(term)
    +showAll()
    -paragraphs(term) HTMLElement[]
  }
  class ScreenTools {
    <<interface>>
    +CaseDetails details
    +InterviewActions actions
    +DefinitionsView definitions
    +Popup popup
    +fill(text) string
  }
  class InterviewActions {
    <<interface>>
    +begin(details)
    +answer(value)
    +back()
    +change(fact)
    +startOver()
    +nextDependent()
    +openHousehold(taxYear)
    +print()
  }
  class screens {
    <<module>>
    +startScreen(tools, nextDependent) HTMLElement
    +questionScreen(state, tools) HTMLElement
    +householdStartScreen(details, nextChild, actions) HTMLElement
    +householdResultScreen(done, tools) HTMLElement
    +resultScreen(state, tools) HTMLElement
    +answersPanel(list, answerFor, tools) HTMLElement
    +benefitExplanation(verdict, path, tools) HTMLElement
  }
  class dom {
    <<module>>
    +h(tag, props, children) HTMLElement
    +button(label, onClick, className) HTMLButtonElement
  }
  class Interview

  class HouseholdView {
    -HouseholdInterview interview
    +boolean isOpen
    +open(taxYear)
    +fill(text) string
    +page() PageParts
  }

  App *-- Interview
  App *-- HouseholdView
  HouseholdView ..> screens : draws
  App *-- ErrorReporter
  App *-- Popup
  App *-- DefinitionsView
  DefinitionsView --> Popup
  App ..> ScreenTools : builds
  ScreenTools --> InterviewActions
  ScreenTools --> DefinitionsView
  ScreenTools --> Popup
  App ..> screens : draws
  screens ..> ScreenTools
  screens ..> dom
```
