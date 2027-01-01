import { Interview } from '../interview/interview';
import { QuestionState, ResultState } from '../interview/interviewStates';
import type { CaseDetails } from '../model/caseDetails';
import type { FactId } from '../model/factCatalog';
import { fillText } from '../model/text';
import { answersPanel } from './answersPanel';
import { DefinitionsView } from './definitions';
import { button, h } from './dom';
import { ErrorReporter } from './errorReporter';
import { HouseholdView } from './householdView';
import { Popup } from './popup';
import { questionScreen } from './questionScreen';
import { resultScreen } from './resultScreen';
import type { InterviewActions, ScreenTools } from './screenTools';
import { startScreen } from './startScreen';

/** What the current screen puts on the page. */
export interface PageParts {
  readonly screen: HTMLElement;
  readonly answers: HTMLElement;
  readonly caseLine: string;
}

/** The page: lays it out once, then redraws the current screen and the answers list after every action. */
export class App {
  private readonly interview = new Interview();
  private readonly banner = h('div', { class: 'error-banner', attrs: { role: 'alert' } });
  private readonly caseLine = h('p', { class: 'case-line' });
  private readonly printDate = h('p', { class: 'print-only print-date' });
  private readonly screen = h('main', { class: 'screen-area', attrs: { 'aria-live': 'polite' } });
  private readonly aside = h('aside', { class: 'answers-area' });
  private readonly errors = new ErrorReporter(this.banner);
  private readonly popup: Popup;
  private readonly definitions: DefinitionsView;
  /** The parent, child and grandparent questions; takes over the page while it is open. */
  private readonly household: HouseholdView;

  /**
   * Sets up the page's parts; nothing is drawn until start.
   * @param root - The element the page is drawn into.
   */
  constructor(private readonly root: HTMLElement) {
    this.popup = new Popup(root);
    this.definitions = new DefinitionsView(this.popup, (text) => this.fill(text));
    this.household = new HouseholdView({ definitions: this.definitions, popup: this.popup, run: (action) => this.run(action), print: () => window.print() });
  }

  /** Installs the error handler, lays out the page, hooks up the keyboard and printing, and draws the start screen. */
  start(): void {
    this.errors.install();
    this.banner.hidden = true;
    this.root.prepend(this.header(), this.banner, h('div', { class: 'layout' }, this.screen, this.aside), this.footer());
    document.addEventListener('keydown', this.errors.guard((event: KeyboardEvent) => this.shortcut(event)));
    window.addEventListener('beforeprint', this.errors.guard(() => this.beforePrint()));
    window.addEventListener('afterprint', this.errors.guard(() => this.afterPrint()));
    this.errors.guard(() => this.render())();
  }

  /**
   * Redraws the current screen, the answers list and the case line, and moves focus to the screen's heading.
   * @throws {Error} When a screen can't be drawn; callers run this through the error handler.
   */
  private render(): void {
    const page = this.household.isOpen ? this.household.page() : this.taxpayerPage();
    this.screen.replaceChildren(page.screen);
    this.aside.replaceChildren(page.answers);
    this.caseLine.textContent = page.caseLine;
    page.screen.querySelector<HTMLElement>('h2')?.focus();
  }

  /**
   * Builds the one-taxpayer calculator's current screen, answer list and case line.
   * @returns The page's parts.
   * @throws {Error} When a screen can't be drawn.
   */
  private taxpayerPage(): PageParts {
    const tools = this.tools();
    const state = this.interview.state;
    const screen = state instanceof QuestionState ? questionScreen(state, tools)
      : state instanceof ResultState ? resultScreen(state, tools)
      : startScreen(tools, this.interview.answerFor('tpCitizenship') !== undefined);
    const list = state instanceof QuestionState || state instanceof ResultState ? state.walk.answers : undefined;
    const answers = answersPanel(list, (fact) => this.interview.answerFor(fact), tools);
    return { screen, answers, caseLine: caseLine(this.interview.caseDetails) };
  }

  /**
   * Gathers what every screen needs: the case details, the actions, definitions, the popup and text filling.
   * @returns The screen tools.
   */
  private tools(): ScreenTools {
    const details = this.interview.caseDetails;
    return { details, actions: this.actions(), definitions: this.definitions, popup: this.popup, fill: (text) => this.fill(text) };
  }

  /**
   * Fills the placeholders in question or explanation text with this case's names, year and filing status.
   * @param text - Text with placeholders such as {dep}.
   * @returns The filled-in text.
   * @throws {Error} When the tax year isn't supported.
   */
  private fill(text: string): string {
    if (this.household.isOpen) return this.household.fill(text);
    return fillText(text, this.interview.caseDetails, this.interview.filingJointly);
  }

  /**
   * Builds the actions the screens' buttons call. Each one goes through the error handler, then redraws.
   * @returns The actions.
   */
  private actions(): InterviewActions {
    return {
      begin: this.run((details: CaseDetails) => this.interview.begin(details)),
      answer: this.run((value: string) => this.interview.answer(value)),
      back: this.run(() => this.interview.back()),
      change: this.run((fact: FactId) => this.interview.change(fact)),
      startOver: this.run(() => this.interview.startOver()),
      nextDependent: this.run(() => this.interview.nextDependent()),
      openHousehold: this.run((taxYear: number) => this.household.open(taxYear)),
      print: this.errors.guard(() => window.print()),
    };
  }

  /**
   * Wraps an action so that it goes through the error handler, then redraws.
   * @param action - What a button does.
   * @returns The wrapped action.
   */
  private run<A extends unknown[]>(action: (...args: A) => void): (...args: A) => void {
    return this.errors.guard((...args: A) => { action(...args); this.render(); });
  }

  /** The printout dates itself and opens every explanation, however printing was started. */
  private beforePrint(): void {
    this.printDate.textContent = `Prepared ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}`;
    for (const row of this.screen.querySelectorAll('details')) {
      row.dataset.wasOpen = String(row.open);
      row.open = true;
    }
  }

  /** Closes again the explanations that were closed before printing. */
  private afterPrint(): void {
    for (const row of this.screen.querySelectorAll('details')) row.open = row.dataset.wasOpen === 'true';
  }

  /**
   * Keyboard shortcuts: number keys pick an answer (1 = first button); Y and N answer Yes/No questions.
   * Ignored while typing in a field or with a popup open.
   * @param event - The key press.
   */
  private shortcut(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();
    const index = key === 'y' ? 1 : key === 'n' ? 2 : Number(key);
    const options = this.screen.querySelectorAll<HTMLButtonElement>('.options .option');
    if (options.length === 2 || (key !== 'y' && key !== 'n')) options[index - 1]?.click();
  }

  /**
   * Builds the page header: the title, the case line, the print date and the Definitions button.
   * @returns The header element.
   */
  private header(): HTMLElement {
    return h('header', { class: 'page-header' },
      h('div', {}, h('h1', { text: 'Qualifying Child or Relative Calculator' }), this.caseLine,
        this.printDate),
      button('Definitions', () => this.definitions.showAll(), 'button screen-only'));
  }

  /**
   * Builds the page footer with the source, the not-tax-advice note and the version number.
   * @returns The footer element.
   */
  private footer(): HTMLElement {
    return h('footer', { class: 'page-footer' }, h('p', {
      text: 'Based on the AARP Foundation Tax-Aide Qualifying Child or Relative Resource Tool (rev. 2026-09). ' +
        'For use by Tax-Aide volunteers. Not tax advice: confirm results with NTTC 4012 and IRS publications. Nothing you enter is saved.',
    }), h('p', { class: 'version', text: `Version ${__APP_VERSION__}` }));
  }
}

/**
 * Builds the line under the title: the tax year and any names entered.
 * @param details - The tax year and names.
 * @returns The line, such as "Tax year 2026  ·  Taxpayer: Pat".
 */
function caseLine(details: CaseDetails): string {
  const parts = [`Tax year ${details.taxYear}`];
  if (details.taxpayerName.trim()) parts.push(`Taxpayer: ${details.taxpayerName.trim()}`);
  if (details.dependentName.trim()) parts.push(`Dependent: ${details.dependentName.trim()}`);
  return parts.join('  ·  ');
}
