// node scripts/sync.mjs --app website|storefront|backend [--check]: copies the generated files of dist/ into an app (the app builds from its own copy,
// never from a path outside its folder). --check only compares and exits 1 on a difference. No dependency.
import fs from 'node:fs';
import path from 'node:path';
import { isMain, ROOT } from './lib.mjs';

// app -> { the folder of dist/ it takes, the directory inside the repository it writes to }.
export const APPS = {
  website: { from: 'website', dir: 'website/src', targets: { 'business.mjs': 'lib/business.mjs', 'stores/': 'content/stores/' } },
  storefront: { from: 'storefront', dir: 'backend/apps/storefront/src/lib/data', targets: { 'business.generated.ts': 'business.generated.ts' } },
  backend: { from: 'backend', dir: 'backend/apps/backend/src/lib', targets: { 'business.generated.ts': 'business.generated.ts' } },
};

export function sync(app, { check = false, root = path.resolve(ROOT, '..') } = {}) {
  const target = APPS[app];
  if (!target) throw new Error(`unknown app "${app}" (known: ${Object.keys(APPS).join(', ')})`);
  const changed = [], base = path.join(ROOT, 'dist', target.from);
  const list = (dir, rel = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? list(path.join(dir, f.name), `${rel}${f.name}/`) : [`${rel}${f.name}`]));
  for (const file of list(base)) {
    const key = Object.keys(target.targets).find((k) => (k.endsWith('/') ? file.startsWith(k) : file === k));
    if (!key) throw new Error(`dist/${target.from}/${file} has no target in APPS.${app}`);
    const rel = key.endsWith('/') ? target.targets[key] + file.slice(key.length) : target.targets[key];
    const dest = path.join(root, target.dir, rel), data = fs.readFileSync(path.join(base, file));
    if (fs.existsSync(dest) && fs.readFileSync(dest).equals(data)) continue;
    changed.push(path.join(target.dir, rel));
    if (!check) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, data); }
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
