import type { Answers } from '../model/answers';
import { YES } from '../model/choices';
import type { FactId } from '../model/factCatalog';

/** The taxpayer questions, in the order asked, each with when it applies. */
interface TaxpayerStep {
  readonly fact: FactId;
  readonly askWhen: (answers: Answers) => boolean;
}

const said = (answers: Answers, id: FactId) => answers.valueOf(id) === YES;
const always = () => true;
const married = (a: Answers) => said(a, 'tpMarried');
const joint = (a: Answers) => married(a) && said(a, 'filingJointly');
const marriedNotJoint = (a: Answers) => married(a) && !said(a, 'filingJointly');

const STEPS: readonly TaxpayerStep[] = [
  { fact: 'tpCitizenship', askWhen: always },
  { fact: 'tpHasSsn', askWhen: always },
  { fact: 'tpMarried', askWhen: always },
  { fact: 'filingJointly', askWhen: married },
  { fact: 'spouseCitizenship', askWhen: joint },
  { fact: 'spouseHasSsn', askWhen: joint },
  { fact: 'livedApartFromSpouse', askWhen: marriedNotJoint },
  { fact: 'spouseNonresidentAlien', askWhen: marriedNotJoint },
  { fact: 'spouseDiedRecently', askWhen: (a) => !married(a) },
  { fact: 'tpCanBeClaimed', askWhen: always },
  { fact: 'tpIsQualifyingChildOfAnother', askWhen: (a) => said(a, 'tpCanBeClaimed') },
  // Only head of household and QSS use this, and neither applies to a joint return.
  { fact: 'paidOverHalfHomeCost', askWhen: (a) => !joint(a) },
];

/** The taxpayer facts that apply to these answers, in order. Stops at the first one not answered yet. */
function applicableSteps(answers: Answers): FactId[] {
  const facts: FactId[] = [];
  for (const step of STEPS) {
    if (!step.askWhen(answers)) continue;
    facts.push(step.fact);
    if (!answers.has(step.fact)) break;
  }
  return facts;
}

/** The next taxpayer question to ask, or undefined once they are all answered. */
export function nextTaxpayerQuestion(answers: Answers): FactId | undefined {
  return applicableSteps(answers).find((fact) => !answers.has(fact));
}

/** The taxpayer facts that were answered and apply, for the "Your answers" list. */
export function taxpayerFactsUsed(answers: Answers): FactId[] {
  return applicableSteps(answers).filter((fact) => answers.has(fact));
}

