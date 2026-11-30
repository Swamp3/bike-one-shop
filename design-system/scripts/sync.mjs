// node scripts/sync.mjs --app website [--check]: copies the generated files of dist/ into an app (the app builds from its own copy,
// never from a path outside its folder). --check only compares and exits 1 on a difference. No dependency.
import fs from 'node:fs';
import path from 'node:path';
import { isMain, ROOT } from './lib.mjs';

// app -> { directory inside the repository, dist file -> file name in that directory }
export const APPS = {
  website: { dir: 'website/src/styles', files: { 'tokens.css': 'tokens.css', 'tokens.mjs': 'tokens.mjs' } },
};

export function sync(app, { check = false, root = path.resolve(ROOT, '..') } = {}) {
  const target = APPS[app];
  if (!target) throw new Error(`unknown app "${app}" (known: ${Object.keys(APPS).join(', ')})`);
  const changed = [];
  for (const [from, to] of Object.entries(target.files)) {
    const text = fs.readFileSync(path.join(ROOT, 'dist', from), 'utf8');
    const dest = path.join(root, target.dir, to);
    if (fs.existsSync(dest) && fs.readFileSync(dest, 'utf8') === text) continue;
    changed.push(path.join(target.dir, to));
    if (!check) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, text); }
  }
  return changed;
}

if (isMain(import.meta.url)) {
  const i = process.argv.indexOf('--app'), app = process.argv[i + 1];
  if (i < 0 || !app) { console.error('usage: node scripts/sync.mjs --app <name> [--check]'); process.exit(2); }
  const check = process.argv.includes('--check');
  const changed = sync(app, { check });
  console.log(check ? (changed.length ? `${app}: out of sync: ${changed.join(', ')}` : `${app}: in sync`) : `${app}: ${changed.length ? `updated ${changed.join(', ')}` : 'already in sync'}`);
  process.exit(check && changed.length ? 1 : 0);
}
