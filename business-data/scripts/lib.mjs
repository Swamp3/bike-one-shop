// Shared by build, check and sync: paths and the three source files. No dependency.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
export const isMain = (url) => process.argv[1] !== undefined && fileURLToPath(url) === path.resolve(process.argv[1]);

/** The three hand-edited files: { company, sites, stores, special }. */
export function readSource() {
  const { company, sites } = readJson('data/company.json');
  return { company, sites, stores: readJson('data/stores.json').stores, special: readJson('data/special-hours.json').special };
}
