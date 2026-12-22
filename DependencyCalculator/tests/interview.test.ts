import { Interview } from '../src/interview/interview';
import { QuestionState, ResultState, StartState } from '../src/interview/interviewStates';

/**
 * Starts an interview past the start screen.
 * @returns The interview, on its first question.
 */
function started(): Interview {
  const interview = new Interview();
  interview.begin({ taxYear: 2026, taxpayerName: 'Pat', dependentName: 'Sam' });
  return interview;
}

/** The question on screen; only for an interview known to be on a question. */
const question = (interview: Interview) => (interview.state as QuestionState).walk.fact;

describe('moving around the interview', () => {
  it('starts with the taxpayer questions', () => {
    expect(question(started())).toBe('tpCitizenship');
  });

  it('goes Back to the last question and remembers the earlier answer', () => {
    const interview = started();
    interview.answer('usCitizen');
    interview.back();
    const state = interview.state as QuestionState;
    expect(state.walk.fact).toBe('tpCitizenship');
    expect(state.previousAnswer).toBe('usCitizen');
  });

  it('goes Back from the first question to the start screen', () => {
    const interview = started();
    interview.back();
    expect(interview.state).toBeInstanceOf(StartState);
  });

  it('asks a changed question again and keeps the answers that still apply', () => {
    const interview = started();
    interview.answer('usCitizen');
    interview.answer('yes');
    interview.change('tpCitizenship');
    expect(question(interview)).toBe('tpCitizenship');
    interview.answer('residentAlien');
    expect(question(interview)).toBe('tpMarried');
  });

  it('keeps the taxpayer answers and name for the next dependent', () => {
    const interview = started();
    for (const value of ['usCitizen', 'yes', 'no', 'no', 'no', 'yes', 'usCitizen']) interview.answer(value);
    interview.nextDependent();
    expect(interview.caseDetails.taxpayerName).toBe('Pat');
    expect(interview.caseDetails.dependentName).toBe('');
    interview.begin({ ...interview.caseDetails, dependentName: 'Alex' });
    expect(question(interview)).toBe('depCitizenship');
  });

  it('clears everything on Start over', () => {
    const interview = started();
    interview.answer('usCitizen');
    interview.startOver();
    expect(interview.answerFor('tpCitizenship')).toBeUndefined();
    expect(interview.caseDetails.taxpayerName).toBe('');
  });

  it('refuses an answer when no question is waiting', () => {
    const interview = new Interview();
    expect(() => interview.answer('yes')).toThrow(/no question/);
    expect(interview.state).not.toBeInstanceOf(ResultState);
  });
});
