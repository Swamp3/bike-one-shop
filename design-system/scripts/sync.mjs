// node scripts/sync.mjs --app website [--check]: copies the generated files of dist/ into an app (the app builds from its own copy,
// never from a path outside its folder). --check only compares and exits 1 on a difference. --fonts also copies fonts.css and fonts/
// (the woff2 files and their licences) into the app's fontsDir (the website and the shop both do). No dependency.
import fs from 'node:fs';
import path from 'node:path';
import { isMain, ROOT } from './lib.mjs';

// app -> { directory inside the repository, dist file -> file name in that directory, directory for --fonts }
export const APPS = {
  website: { dir: 'website/src/styles', files: { 'tokens.css': 'tokens.css', 'tokens.mjs': 'tokens.mjs' }, fontsDir: 'website/src/assets/brand-fonts' },
  // the shop: one folder of copies (the dark scheme too, the shop has one); next/font/local reads the woff2 files, fonts.css is copied but not imported
  storefront: { dir: 'backend/apps/storefront/src/styles/design-system', files: { 'tokens.css': 'tokens.css', 'tokens-dark.css': 'tokens-dark.css', 'tailwind-preset.cjs': 'tailwind-preset.cjs' }, fontsDir: 'backend/apps/storefront/src/styles/design-system' },
};

export function sync(app, { check = false, fonts = false, root = path.resolve(ROOT, '..') } = {}) {
  const target = APPS[app];
  if (!target) throw new Error(`unknown app "${app}" (known: ${Object.keys(APPS).join(', ')})`);
  const changed = [];
  const copy = (from, dir, to) => {
    const data = fs.readFileSync(path.join(ROOT, 'dist', from)), dest = path.join(root, dir, to);
    if (fs.existsSync(dest) && fs.readFileSync(dest).equals(data)) return;
    changed.push(path.join(dir, to));
    if (!check) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, data); }
  };
  for (const [from, to] of Object.entries(target.files)) copy(from, target.dir, to);
  if (fonts) {
    copy('fonts.css', target.fontsDir, 'fonts.css');
    for (const f of fs.readdirSync(path.join(ROOT, 'dist/fonts'))) copy(`fonts/${f}`, target.fontsDir, `fonts/${f}`);
  }
  return changed;
}

if (isMain(import.meta.url)) {
  const i = process.argv.indexOf('--app'), app = process.argv[i + 1];
  if (i < 0 || !app) { console.error('usage: node scripts/sync.mjs --app <name> [--check] [--fonts]'); process.exit(2); }
  const check = process.argv.includes('--check');
  const changed = sync(app, { check, fonts: process.argv.includes('--fonts') });
  console.log(check ? (changed.length ? `${app}: out of sync: ${changed.join(', ')}` : `${app}: in sync`) : `${app}: ${changed.length ? `updated ${changed.join(', ')}` : 'already in sync'}`);
  process.exit(check && changed.length ? 1 : 0);
}
