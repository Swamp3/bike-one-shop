// The name records of a woff2 font as a Map of name ID to string, read without a font library (header, table directory, one brotli stream).
// Used by `npm run check` to prove that the OFL copyright (ID 0) and licence URL (ID 14) are still in every cut. A sibling of website/tools/lib/woff2-cmap.mjs
// (the website cannot import outside its folder); `name` is never a transformed table, so the directory walk needs only the lengths.
import zlib from 'node:zlib';

const KNOWN = 'cmap|head|hhea|hmtx|maxp|name|OS/2|post|cvt |fpgm|glyf|loca|prep|CFF |VORG|EBDT|EBLC|gasp|hdmx|kern|LTSH|PCLT|VDMX|vhea|vmtx|BASE|GDEF|GPOS|GSUB|EBSC|JSTF|MATH|CBDT|CBLC|COLR|CPAL|SVG |sbix|acnt|avar|bdat|bloc|bsln|cvar|fdsc|feat|fmtx|fvar|gvar|hsty|just|lcar|mort|morx|opbd|prop|trak|Zapf|Silf|Glat|Gloc|Feat|Sill'.split('|');

export function woff2Names(buf) {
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
  for (const t of tables) {
    if (t.tag === 'name') {
      const n = data.subarray(at, at + t.length), count = n.readUInt16BE(2), store = n.readUInt16BE(4), out = new Map();
      for (let i = 0; i < count; i++) {
        const o = 6 + i * 12, platform = n.readUInt16BE(o), id = n.readUInt16BE(o + 6), len = n.readUInt16BE(o + 8), s = store + n.readUInt16BE(o + 10);
        if (!out.has(id)) out.set(id, platform === 0 || platform === 3 ? Buffer.from(n.subarray(s, s + len)).swap16().toString('utf16le') : n.toString('latin1', s, s + len));
      }
      return out;
    }
    at += t.length;
  }
  throw new Error('no name table');
}

/** Problems with the OFL notices of one font file: the copyright (ID 0) and the licence URL (ID 14) must name the licence. [] when fine. */
export function licenceProblems(buf) {
  const names = woff2Names(buf), out = [];
  if (!/Copyright/.test(names.get(0) ?? '')) out.push('name ID 0 (copyright) is missing');
  if (!/OFL|openfontlicense/i.test(names.get(14) ?? '')) out.push('name ID 14 (licence URL, the OFL) is missing');
  return out;
}
