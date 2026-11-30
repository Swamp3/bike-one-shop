// Shared helpers of build, check and sync: read tokens.json, flatten it to CSS custom properties, WCAG contrast.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

/** Groups of tokens.json become CSS custom properties: --<group prefix>-<key>; a group's `$extensions.bikeone.prefix` ('' = none) overrides its name. */
export function flatten(source) {
  const out = [];
  for (const [group, g] of Object.entries(source)) {
    if (group.startsWith('$') || typeof g !== 'object' || g === null) continue;
    const prefix = g.$extensions?.bikeone?.prefix ?? group;
    for (const [key, t] of Object.entries(g)) {
      if (key.startsWith('$')) continue;
      if (typeof t?.$value !== 'string') throw new Error(`token ${group}.${key} has no string $value`);
      out.push({ group, key, name: `--${[prefix, key].filter(Boolean).join('-')}`, type: t.$type, value: t.$value, dark: t.$extensions?.mode?.dark, description: t.$description, css: t.$extensions?.bikeone?.css });
    }
  }
  const dup = out.find((t, i) => out.findIndex((u) => u.name === t.name) !== i);
  if (dup) throw new Error(`duplicate token ${dup.name}`);
  return out;
}

/** { '--bg': '#f8f9fa' } for one scheme: dark overrides the light value where it defines one. */
export function scheme(list, mode) {
  return Object.fromEntries(list.map((t) => [t.name, mode === 'dark' ? (t.dark ?? t.value) : t.value]));
}

const channel = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const rgb = (hex) => { const h = hex.replace('#', ''); const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
export const ratio = (a, b) => { const [hi, lo] = [a, b].map((x) => { const [r, g, bl] = rgb(x); return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(bl); }).sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
export const isHex = (v) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

/** Every pair of pairs.json in one scheme: [{ fg, bg, min, use, a, b, ratio, ok, problem }]. A name starting with -- is a token. */
export function evaluatePairs(pairs, colours) {
  return pairs.map(({ fg, bg, min, use }) => {
    const a = colours[fg] ?? fg, b = colours[bg] ?? bg;
    if (!isHex(a) || !isHex(b)) return { fg, bg, min, use, a, b, ratio: NaN, ok: false, problem: `contrast pair ${fg}/${bg}: not a token or colour` };
    const r = ratio(a, b);
    return { fg, bg, min, use, a, b, ratio: r, ok: r >= min, problem: r >= min ? null : `contrast ${fg} ${a} on ${bg} ${b} is ${r.toFixed(2)}:1, need ${min}:1 (${use})` };
  });
}

export const isMain = (url) => process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(url);
