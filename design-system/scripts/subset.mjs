// npm run fonts: cuts the German-only subsets of the brand fonts (dist/fonts/<pkg>-de-<weight>.woff2) from the `latin` files of the
// @fontsource packages with pyftsubset (fontTools + brotli). pyftsubset is a one-off tool, not a dependency of the repository: the
// cut files are committed, so build, check and every app work without Python. Run this only when a font, a weight or the character set changes.
//   PYFTSUBSET=/path/to/pyftsubset npm run fonts     (or pyftsubset on the PATH; pip install fonttools brotli in a throwaway venv)
// --name-IDs=* keeps the name table whole: the OFL copyright (ID 0) and licence URL (ID 14) must stay in every shipped file (pyftsubset drops IDs 7 and up by default).
// Same method as the website's first German cut (website/docs/fonts.md, d81): only glyphs go, every layout feature (kerning, tnum, ...) stays.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isMain, ROOT } from './lib.mjs';
import { FONTS, fontFile, GERMAN, latinFile } from './specimen.mjs';

if (isMain(import.meta.url)) {
  const tool = process.env.PYFTSUBSET || 'pyftsubset';
  fs.mkdirSync(path.join(ROOT, 'dist/fonts'), { recursive: true });
  for (const f of FONTS) for (const w of f.weights) {
    const from = path.join(ROOT, 'node_modules/@fontsource', f.pkg, 'files', latinFile(f.pkg, w)), to = path.join(ROOT, 'dist/fonts', fontFile(f.pkg, w));
    if (!fs.existsSync(from)) { console.error(`design-system: ${from} is missing: run npm install in design-system/`); process.exit(2); }
    try { execFileSync(tool, [from, `--unicodes=${GERMAN}`, '--flavor=woff2', "--layout-features=*", '--name-IDs=*', `--output-file=${to}`], { stdio: 'inherit' }); }
    catch (e) { console.error(`design-system: could not run ${tool} (${e.code ?? e.message}): set PYFTSUBSET to the pyftsubset of a venv with fonttools and brotli`); process.exit(2); }
    console.log(`${fontFile(f.pkg, w)}: ${fs.statSync(from).size} -> ${fs.statSync(to).size} bytes`);
  }
}
