// Sketch only (not part of website/): run from website/ as `node ../.working-files/website-wp-remnants/proposed-wp-assertions.mjs`
// after `npm run build`. Shows the assertions proposed for tools/checks/wp.mjs and which of them fail today.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const DIST = path.resolve('dist');
const problems = [];
const walk = (d, f) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p, f) : f(p, path.relative(DIST, p)); } };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// 1. known WordPress icons (extend the list with w-logo-blue.png, w-logo-blue-white-bg.png of wp-includes/images)
const KNOWN_WP = { c965a500f698483526faf92ac286047cecd825608cd1d83276de392b30a13a83: 'WordPress default /favicon.ico (80x80 "W", capture/assets/root-favicon.ico)' };
// 2. real ICO container with 16, 32 and 48
const ico = fs.readFileSync(path.join(DIST, 'favicon.ico'));
if (KNOWN_WP[sha(ico)]) problems.push(`favicon.ico is ${KNOWN_WP[sha(ico)]}`);
if (!(ico.readUInt16LE(0) === 0 && ico.readUInt16LE(2) === 1)) problems.push('favicon.ico is not an ICO container (magic bytes are not 00 00 01 00)');
else { const n = ico.readUInt16LE(4); const sizes = [...Array(n)].map((_, i) => ico[6 + 16 * i] || 256); for (const s of [16, 32, 48]) if (!sizes.includes(s)) problems.push(`favicon.ico has no ${s}x${s} image (has ${sizes})`); }
// 3. apple-touch-icon 180x180 PNG
const at = fs.readFileSync(path.join(DIST, 'apple-touch-icon.png'));
if (at.readUInt32BE(16) !== 180 || at.readUInt32BE(20) !== 180) problems.push(`apple-touch-icon.png is ${at.readUInt32BE(16)}x${at.readUInt32BE(20)}, not 180x180`);
// 4. no WordPress-style names, 5. no metadata strings in any binary of dist, 6. foreign hosts and generator in text
const NAME = /(^|[\/_.-])(wp-|cropped-|elementor|woocommerce|placeholder|gravatar)|-scaled\.|-\d{2,4}x\d{2,4}\.(jpe?g|png|webp|avif)$/i;
const META = /wordpress|yoast|elementor|woocommerce|gravatar|adobe imageready|cvires|strato-hosting|la-studioweb/i;
const HOSTS = /cvires\.at|strato-hosting|la-studioweb|blackinc\.cc|gmpg\.org|api\.w\.org|<meta[^>]+generator/i;
walk(DIST, (p, rel) => {
  if (rel.startsWith('.prerender')) return;
  if (NAME.test(rel)) problems.push(`${rel}: WordPress-style file name`);
  const buf = fs.readFileSync(p);
  const isText = /\.(html|xml|txt|json|css|js|csv)$|^_(headers|redirects)$/.test(rel);
  if (!isText) { const m = META.exec(buf.toString('latin1')); if (m) problems.push(`${rel}: metadata string "${m[0]}"`); }
  else if (rel !== '_redirects') { const m = HOSTS.exec(buf.toString('utf8')); if (m) problems.push(`${rel}: foreign or WordPress host/tag "${m[0]}"`); }
});
// 7. head: an explicit <link rel="icon"> with type/sizes on every page
walk(DIST, (p, rel) => { if (!rel.endsWith('.html')) return; const h = fs.readFileSync(p, 'utf8'); if (!/<link rel="icon"[^>]+sizes=/.test(h)) problems.push(`${rel}: no <link rel="icon" ... sizes=>`); });
console.log(problems.length ? problems.slice(0, 12).join('\n') + (problems.length > 12 ? `\n... ${problems.length} total` : '') : 'ok');
