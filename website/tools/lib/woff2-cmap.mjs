// The code points a woff2 font maps to a glyph (its cmap), read without a font library: header, table directory, one brotli stream
// (node:zlib), the cmap table (formats 4 and 12; glyf and loca are the transformed tables, cmap never is). Used by the `size` check to prove
// that the German subset really holds every character a page shows.
import zlib from 'node:zlib';

// the 63 table tags that a woff2 directory entry may name by index (WOFF2 spec, 5.1)
const KNOWN = 'cmap|head|hhea|hmtx|maxp|name|OS/2|post|cvt |fpgm|glyf|loca|prep|CFF |VORG|EBDT|EBLC|gasp|hdmx|kern|LTSH|PCLT|VDMX|vhea|vmtx|BASE|GDEF|GPOS|GSUB|EBSC|JSTF|MATH|CBDT|CBLC|COLR|CPAL|SVG |sbix|acnt|avar|bdat|bloc|bsln|cvar|fdsc|feat|fmtx|fvar|gvar|hsty|just|lcar|mort|morx|opbd|prop|trak|Zapf|Silf|Glat|Gloc|Feat|Sill'.split('|');

/** The (untransformed) table `want` of a woff2 file as a Buffer; glyf and loca are not supported. */
export function woff2Table(buf, want) {
  if (buf.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a woff2 file');
  const count = buf.readUInt16BE(12), compressed = buf.readUInt32BE(20);
  let p = 48;
  const base128 = () => { let v = 0; for (let i = 0; i < 5; i++) { const b = buf.readUInt8(p++); v = v * 128 + (b & 0x7f); if (!(b & 0x80)) return v; } throw new Error('bad UIntBase128'); };
  const tables = [];
  for (let i = 0; i < count; i++) {
    const flags = buf.readUInt8(p++), index = flags & 0x3f, version = flags >> 6;
    let tag;
    if (index === 0x3f) { tag = buf.toString('latin1', p, p + 4); p += 4; } else tag = KNOWN[index] ?? '';
    const length = base128(), transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    tables.push({ tag, length: transformed ? base128() : length });
  }
  const data = zlib.brotliDecompressSync(buf.subarray(p, p + compressed));
  let at = 0;
  for (const t of tables) { if (t.tag === want) return data.subarray(at, at + t.length); at += t.length; }
  throw new Error(`no ${want} table`);
}

/** The cmap table of a woff2 file as a Buffer. */
export const cmapTable = (buf) => woff2Table(buf, 'cmap');

/** Name records of a woff2 font as a Map of name ID to string (the first record per ID; UTF-16BE for platform 0 and 3, otherwise latin1). */
export function woff2Names(buf) {
  const t = woff2Table(buf, 'name'), count = t.readUInt16BE(2), store = t.readUInt16BE(4), out = new Map();
  for (let i = 0; i < count; i++) {
    const o = 6 + i * 12, platform = t.readUInt16BE(o), id = t.readUInt16BE(o + 6), len = t.readUInt16BE(o + 8), at = store + t.readUInt16BE(o + 10);
    if (out.has(id)) continue;
    const raw = t.subarray(at, at + len);
    out.set(id, platform === 0 || platform === 3 ? Buffer.from(raw).swap16().toString('utf16le') : raw.toString('latin1'));
  }
  return out;
}

/** Set of code points with a glyph, from a cmap table. */
export function cmapCodePoints(cmap) {
  const out = new Set();
  const n = cmap.readUInt16BE(2);
  for (let i = 0; i < n; i++) {
    const at = cmap.readUInt32BE(4 + i * 8 + 4), format = cmap.readUInt16BE(at);
    if (format === 12) {
      for (let g = 0, groups = cmap.readUInt32BE(at + 12); g < groups; g++) {
        const o = at + 16 + g * 12, start = cmap.readUInt32BE(o), end = cmap.readUInt32BE(o + 4), glyph = cmap.readUInt32BE(o + 8);
        for (let c = start; c <= end; c++) if (glyph + (c - start) !== 0) out.add(c);
      }
    } else if (format === 4) {
      const segs = cmap.readUInt16BE(at + 6) / 2, ends = at + 14, starts = ends + segs * 2 + 2, deltas = starts + segs * 2, ranges = deltas + segs * 2;
      for (let s = 0; s < segs; s++) {
        const end = cmap.readUInt16BE(ends + s * 2), start = cmap.readUInt16BE(starts + s * 2), delta = cmap.readUInt16BE(deltas + s * 2), off = cmap.readUInt16BE(ranges + s * 2);
        for (let c = start; c <= end && c < 0xffff; c++) {
          const glyph = off === 0 ? (c + delta) & 0xffff : cmap.readUInt16BE(ranges + s * 2 + off + (c - start) * 2);
          if (glyph !== 0) out.add(c);
        }
      }
    }
  }
  return out;
}

/** Set of code points of a woff2 font file (a Buffer). */
export const woff2CodePoints = (buf) => cmapCodePoints(cmapTable(buf));
