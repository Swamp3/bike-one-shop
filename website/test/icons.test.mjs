import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { icoSizes, pngSize } from '../tools/lib/icons.mjs';
import { wpFileName } from '../tools/checks/wp.mjs';

const png = (w, h) => { const b = Buffer.alloc(33); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
const ico = (...sizes) => { const b = Buffer.alloc(6 + 16 * sizes.length); b.writeUInt16LE(1, 2); b.writeUInt16LE(sizes.length, 4); sizes.forEach((s, i) => { b[6 + 16 * i] = s % 256; }); return b; };

test('pngSize reads IHDR and refuses other bytes', () => {
  assert.deepEqual(pngSize(png(180, 180)), { width: 180, height: 180 });
  assert.deepEqual(pngSize(png(192, 96)), { width: 192, height: 96 });
  assert.equal(pngSize(Buffer.from('GIF89a......................')), null);
  assert.equal(pngSize(Buffer.alloc(10)), null);
});

test('icoSizes lists the images of a container, 0 means 256, a PNG under an .ico name is no ICO', () => {
  assert.deepEqual(icoSizes(ico(16, 32, 48)), [16, 32, 48]);
  assert.deepEqual(icoSizes(ico(256)), [256]);
  assert.equal(icoSizes(png(80, 80)), null);
  assert.equal(icoSizes(ico()), null);
  assert.equal(icoSizes(Buffer.from([0, 0, 1, 0, 3, 0, 16, 16])), null, 'directory cut short');
});

test('the shipped favicon.ico is a real ICO with 16, 32 and 48 px images', () => {
  const sizes = icoSizes(fs.readFileSync(new URL('../public/favicon.ico', import.meta.url)));
  assert.deepEqual(sizes && [...sizes].sort((a, b) => a - b), [16, 32, 48]);
});

test('wpFileName flags old-platform style names only', () => {
  for (const bad of ['img/cropped-icon.png', 'a/foo-scaled.jpg', 'a/team-150x150.jpg', 'wp-icon.png', 'x/img_placeholder.png']) assert.ok(wpFileName(bad), bad);
  for (const ok of ['icon-192.png', 'favicon.ico', '_astro/hero.Abc123.avif', 'apple-touch-icon.png', 'a/sweep.jpg']) assert.equal(wpFileName(ok), false, ok);
});
