import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { woff2CodePoints } from '../tools/lib/woff2-cmap.mjs';

const dir = path.join(import.meta.dirname, '../src/assets/brand-fonts/fonts');
const cp = (file) => woff2CodePoints(fs.readFileSync(path.join(dir, file)));

test('woff2 cmap: the German subsets map the German characters and nothing outside the cut', () => {
  for (const file of ['space-grotesk-de-700.woff2', 'inter-de-400.woff2']) {
    const set = cp(file);
    for (const ch of 'AaÄäÖöÜüßé€„“–›©§ 0123456789') assert.ok(set.has(ch.codePointAt(0)), `${file} lacks ${ch}`);
    for (const ch of 'ƯЖ中') assert.ok(!set.has(ch.codePointAt(0)), `${file} must not map ${ch}`);
    assert.ok(set.size < 200, `${file} has ${set.size} code points: not a subset`);
  }
});

test('woff2 cmap: rejects a file that is not woff2', () => {
  assert.throws(() => woff2CodePoints(Buffer.from('not a font at all, just text, long enough for a header, 0123456789012345678901234567')), /not a woff2 file/);
});
