// Pure readers of the two icon formats the `wp` check inspects (no decoding, headers only).

/** { width, height } of a PNG buffer (IHDR), or null when it is no PNG. */
export function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a || buf.toString('latin1', 12, 16) !== 'IHDR') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** Edge lengths of the images of an ICO container (type 1: 00 00 01 00, then a 16 byte entry per image; 0 means 256), or null when it is no ICO. */
export function icoSizes(buf) {
  if (buf.length < 6 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) return null;
  const count = buf.readUInt16LE(4);
  if (count === 0 || buf.length < 6 + 16 * count) return null;
  return Array.from({ length: count }, (_, i) => buf[6 + 16 * i] || 256);
}
