/// <reference types="node" />
/**
 * Works out the calculator's version number when the page is built: Major.Minor.Change, such as 1.1.004.
 *
 * Major and Minor are set by hand in version.json. Change counts the commits to this folder since
 * version.json last changed, so the commit that starts a version is .000 and each later commit adds one.
 * See docs/versioning.md.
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

/**
 * Builds the version number to show on the page.
 * @param devServer - True for the dev server, whose page may hold changes not committed yet.
 * @returns The version, such as "1.1.004", "1.1.004 (dev)", or just "1.1" when Git can't count the changes.
 * @throws {Error} When version.json is missing or doesn't hold two whole numbers.
 */
export function appVersion(devServer: boolean): string {
  const { major, minor } = readMajorMinor();
  const changes = countChanges();
  if (changes === undefined) return `${major}.${minor}`;
  const version = `${major}.${minor}.${String(changes).padStart(3, '0')}`;
  return devServer ? `${version} (dev)` : version;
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
 * Counts the commits to this folder since version.json last changed.
 * @returns The count, or undefined (with a warning) when Git or the history isn't there, such as in a
 *   copy downloaded as a zip or a shallow clone.
 */
function countChanges(): number | undefined {
  try {
    const start = git('log', '-1', '--format=%H', '--', 'version.json');
    if (!start) throw new Error('version.json has not been committed yet.');
    return Number(git('rev-list', '--count', `${start}..HEAD`, '--', '.'));
  } catch (error) {
    console.warn(`Showing the version without its change number, because Git couldn't count the changes: ${String(error)}`);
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
