/* For Node only: keeps the fetched rulepack in a file, so it is checked once a day and not on every run. */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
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
