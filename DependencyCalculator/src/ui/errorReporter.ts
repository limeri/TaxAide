/**
 * The one place errors reach the person: a banner saying what went wrong and how to recover,
 * with the full error and stack trace written to the browser console for debugging.
 */
export class ErrorReporter {
  /** @param banner - The element that shows the error message. */
  constructor(private readonly banner: HTMLElement) {}

  /** Catches errors that escape every handler, so none goes unreported. */
  install(): void {
    window.addEventListener('error', (event) => this.report(event.error ?? event.message));
    window.addEventListener('unhandledrejection', (event) => this.report(event.reason));
  }

  /**
   * Wraps an event handler so any error it throws is reported the same way. It clears an earlier error first.
   * @param handler - The handler to wrap.
   * @returns A handler that never throws.
   */
  guard<A extends unknown[]>(handler: (...args: A) => void): (...args: A) => void {
    return (...args: A) => {
      try {
        this.clear();
        handler(...args);
      } catch (error) {
        this.report(error);
      }
    };
  }

  /**
   * Shows an error in the banner with how to recover, and writes the full error and stack trace to the console.
   * @param error - What was thrown.
   */
  report(error: unknown): void {
    console.error('Dependency calculator error:', error);
    const message = error instanceof Error ? error.message : String(error);
    this.banner.textContent =
      `Something went wrong: ${message} Press Start Over to begin again. ` +
      'If it keeps happening, the details are in the browser console (F12).';
    this.banner.hidden = false;
  }

  /** Hides the banner and empties it. */
  clear(): void {
    this.banner.hidden = true;
    this.banner.textContent = '';
  }
}
