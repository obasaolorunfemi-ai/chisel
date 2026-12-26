/* For Node only: keeps the fetched rulepack in a file, so it is checked once a day and not on every run, and offers a file for the history. */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import type { DismissalStorage } from './dismiss.js';
import type { PackStorage } from './pack.js';

export function cachePath(env: Record<string, string | undefined> = process.env): string {
  return env.CHISEL_CACHE || join(env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'chisel', 'pack.json');
}

export function fileStorage(path: string = cachePath()): PackStorage {
  return {
    async get() { try { return JSON.parse(await readFile(path, 'utf8')); } catch { return null; } },
    async set(value) {
      await mkdir(dirname(path), { recursive: true });
      // Write beside the file and move it into place, so a run that stops half way leaves the old copy.
      const tmp = `${path}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify(value));
      await rename(tmp, path);
    },
  };
}

/** A small file with the two methods of `localStorage` that `createHistory` and `createDismissals` use. For one process at a time: two that write
 *  at the same moment can lose a count. A service with several processes should give its own store. */
export function fileItems(path: string): DismissalStorage {
  const all = (): Record<string, string> => { try { return JSON.parse(readFileSync(path, 'utf8')) ?? {}; } catch { return {}; } };
  return {
    getItem: (key) => { const v = all()[key]; return typeof v === 'string' ? v : null; },
    setItem(key, value) {
      mkdirSync(dirname(path), { recursive: true });
      const tmp = `${path}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify({ ...all(), [key]: value }));
      renameSync(tmp, path);
    },
  };
}
