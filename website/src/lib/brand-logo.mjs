// Size of a brand logo in px: every logo covers the same area (AREA px²), so a long wordmark is flatter and a compact one
// taller, and all seven look the same size. `scale` (brands.json) is the optical correction per logo, 1 by default.
export const AREA = 2600; // about 135 x 19 px for a 7:1 wordmark

/** { width, height } in whole px for a viewBox "x y w h". */
export function logoBox(viewBox, scale = 1) {
  const [, , w, h] = viewBox.trim().split(/[\s,]+/).map(Number);
  if (!(w > 0 && h > 0)) throw new Error(`logoBox: bad viewBox "${viewBox}"`);
  const height = Math.sqrt(AREA / (w / h)) * scale;
  return { width: Math.round((height * w) / h), height: Math.round(height) };
}
