import type { AnswerSource } from '../model/answers';
import { YES } from '../model/choices';
import type { FactId } from '../model/factCatalog';

/** The taxpayer questions, in the order asked, each with when it applies. */
interface TaxpayerStep {
  readonly fact: FactId;
  readonly askWhen: (answers: AnswerSource) => boolean;
}

/** Small tests on the answers given so far that decide which taxpayer questions apply; none asks a question. */
const said = (answers: AnswerSource, id: FactId) => answers.valueOf(id) === YES;
const always = () => true;
const married = (a: AnswerSource) => said(a, 'tpMarried');
const joint = (a: AnswerSource) => married(a) && said(a, 'filingJointly');
const marriedNotJoint = (a: AnswerSource) => married(a) && !said(a, 'filingJointly');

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
  // Only head of household and QSS use this, and neither applies to a joint return.
  { fact: 'paidOverHalfHomeCost', askWhen: (a) => !joint(a) },
];

/**
 * Lists the taxpayer questions that apply to these answers, in order, stopping at the first one not answered yet.
 * @param answers - The answers given so far.
 * @returns The questions that apply, up to and including the first unanswered one.
 */
function applicableSteps(answers: AnswerSource): FactId[] {
  const facts: FactId[] = [];
  for (const step of STEPS) {
    if (!step.askWhen(answers)) continue;
    facts.push(step.fact);
    if (!answers.has(step.fact)) break;
  }
  return facts;
}

/**
 * Finds the next taxpayer question to ask.
 * @param answers - The answers given so far.
 * @returns The question, or undefined once every one that applies is answered.
 */
export function nextTaxpayerQuestion(answers: AnswerSource): FactId | undefined {
  return applicableSteps(answers).find((fact) => !answers.has(fact));
}

/**
 * Lists the taxpayer questions that were answered and still apply, for the "Your answers" list.
 * @param answers - The answers given so far.
 * @returns Those questions, in the order asked.
 */
export function taxpayerFactsUsed(answers: AnswerSource): FactId[] {
  return applicableSteps(answers).filter((fact) => answers.has(fact));
}

