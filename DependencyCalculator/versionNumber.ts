/// <reference types="node" />
/**
 * Works out the calculator's version when the page is built: Major.Minor.Change and the commit id,
 * such as "1.1.004 (8954a88)".
 *
 * Major and Minor are set by hand in version.json. Change counts the commits to this folder since
 * version.json last changed, so the commit that starts a version is .000 and each later commit adds one.
 * The commit id names the exact code the page was built from. See docs/versioning.md.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));

/** The hand-set part of the version, as stored in version.json. */
interface MajorMinor {
  readonly major: number;
  readonly minor: number;
}

/** What Git says about the code being built: how many changes since the version started, and the latest commit. */
interface History {
  readonly changes: number;
  readonly commit: string;
}

/**
 * Builds the version to show on the page.
 * @param devServer - True for the dev server, whose page may hold changes not committed yet.
 * @returns The version, such as "1.1.004 (8954a88)", "1.1.004 (8954a88, dev)", or just "1.1" when Git
 *   can't read the history.
 * @throws {Error} When version.json is missing or doesn't hold two whole numbers.
 */
export function appVersion(devServer: boolean): string {
  const { major, minor } = readMajorMinor();
  const history = readHistory();
  if (!history) return `${major}.${minor}`;
  const number = `${major}.${minor}.${String(history.changes).padStart(3, '0')}`;
  return `${number} (${history.commit}${devServer ? ', dev' : ''})`;
}

/**
 * Reads Major and Minor from version.json.
 * @returns The two numbers.
 * @throws {Error} When the file is missing or doesn't hold two whole numbers.
 */
function readMajorMinor(): MajorMinor {
  const parsed: Partial<MajorMinor> = JSON.parse(readFileSync(`${HERE}version.json`, 'utf8'));
  if (!Number.isInteger(parsed.major) || !Number.isInteger(parsed.minor)) {
    throw new Error('version.json must hold whole numbers, such as { "major": 1, "minor": 1 }. Fix it and build again.');
  }
  return parsed as MajorMinor;
}

/**
 * Counts the commits to this folder since version.json last changed, and reads the latest commit's short id.
 * @returns The count and id, or undefined (with a warning) when Git or the history isn't there, such as in a
 *   copy downloaded as a zip or a shallow clone.
 */
function readHistory(): History | undefined {
  try {
    const start = git('log', '-1', '--format=%H', '--', 'version.json');
    if (!start) throw new Error('version.json has not been committed yet.');
    const changes = Number(git('rev-list', '--count', `${start}..HEAD`, '--', '.'));
    return { changes, commit: git('rev-parse', '--short', 'HEAD') };
  } catch (error) {
    console.warn(`Showing the version without its change number, because Git couldn't read the history: ${String(error)}`);
    return undefined;
  }
}

/**
 * Runs one Git command in this folder.
 * @param args - The command's arguments.
 * @returns What it printed, trimmed.
 * @throws {Error} When Git isn't installed or the command fails.
 */
function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
