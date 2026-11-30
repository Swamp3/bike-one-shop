// Check `wp`: no WordPress, WooCommerce or old agency/staging trace anywhere that is built or shipped, no allowlist.
//  - dist/: every text file against PATTERNS and STRINGS, every other file (images, icons, films, fonts: read as latin1, so metadata chunks
//    show) against STRINGS; no <meta name="generator">; no WordPress style file name (also in public/); dist/.prerender is never published
//  - dist/_redirects is scanned without its source column (redirect sources may name old WordPress URLs); docs/ is not scanned
//  - icons: favicon.ico is no known WordPress icon and a real ICO with 16, 32 and 48 px images, apple-touch-icon.png is 180x180,
//    icon-192.png and icon-512.png exist at their size, every page links an icon with sizes and an apple-touch-icon whose files exist
//  - sources: src/ against PATTERNS; the text files of public/, tools/ and test/ against STRINGS (PATTERNS would hit the redirect tools).
//    The one exception is this file, which has to name them.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { attr, byTag, DIST, isMain, parseHtml, pages, report, resolveBuilt, ROOT, walk } from '../lib/dist.mjs';
import { icoSizes, pngSize } from '../lib/icons.mjs';

const PATTERNS = [
  /wp-content/i, /wp-includes/i, /wp-json/i, /(^|[^a-z0-9])wp-/i, /woocommerce/i, /yith/i, /(^|[^a-z0-9])vc_/i,
  /revslider/i, /elementor/i, /jquery/i, /xmlrpc/i, /wlwmanifest/i, /generator[^\n]{0,40}(wordpress|woocommerce)/i,
];
// platform, plugin, tool and agency names, the old staging host, link relations of a WordPress head; meant for binaries too
const STRINGS = /wordpress|yoast|elementor|woocommerce|gravatar|adobe imageready|cvires|strato-hosting|la-studioweb|blackinc\.cc|gmpg\.org|api\.w\.org/i;
const GENERATOR = /<meta[^>]+name=["']?generator/i;
// WordPress style file names: wp-*, cropped-*, -scaled., -150x150 thumbnails, plugin placeholders
const NAME = /(^|[/_.-])(wp-|cropped-|elementor|woocommerce|placeholder|gravatar)|-scaled\.|-\d{2,4}x\d{2,4}\.(jpe?g|png|webp|avif)$/i;
// SHA-256 of icons that came with WordPress
const KNOWN_ICONS = { c965a500f698483526faf92ac286047cecd825608cd1d83276de392b30a13a83: 'the WordPress default /favicon.ico (80x80 "W")' };
const TEXT = /\.(html|css|js|mjs|json|xml|txt|astro|ts|md|svg|webmanifest)$/i;
const PNG_ICONS = { 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 };
const SKIP_PRERENDER = (rel) => rel === '.prerender' || rel.startsWith('.prerender/');

export const wpFileName = (rel) => NAME.test(rel);

const scan = (label, content, problems, patterns = [...PATTERNS, STRINGS]) => {
  for (const re of patterns) {
    const m = re.exec(content);
    if (m) { problems.push(`${label}: "${m[0].trim()}" (${re})`); return; }
  }
};

function checkIcons(problems) {
  const read = (rel) => (fs.existsSync(path.join(DIST, rel)) ? fs.readFileSync(path.join(DIST, rel)) : null);
  const ico = read('favicon.ico');
  if (!ico) problems.push('dist/favicon.ico is missing');
  else {
    const known = KNOWN_ICONS[crypto.createHash('sha256').update(ico).digest('hex')];
    if (known) problems.push(`dist/favicon.ico is ${known}`);
    const sizes = icoSizes(ico);
    if (!sizes) problems.push('dist/favicon.ico is not an ICO container (it must start 00 00 01 00)');
    else for (const s of [16, 32, 48]) if (!sizes.includes(s)) problems.push(`dist/favicon.ico has no ${s}x${s} image (has ${sizes.join(', ')})`);
  }
  for (const [file, px] of Object.entries(PNG_ICONS)) {
    const buf = read(file);
    const size = buf && pngSize(buf);
    if (!buf) problems.push(`dist/${file} is missing`);
    else if (!size) problems.push(`dist/${file} is not a PNG`);
    else if (size.width !== px || size.height !== px) problems.push(`dist/${file} is ${size.width}x${size.height}, want ${px}x${px}`);
  }
  for (const page of pages()) {
    const links = byTag(parseHtml(page.file), 'link');
    const icons = links.filter((l) => (attr(l, 'rel') ?? '').split(/\s+/).includes('icon'));
    const touch = links.filter((l) => attr(l, 'rel') === 'apple-touch-icon');
    if (!icons.length) problems.push(`${page.url}: no <link rel="icon">`);
    if (!touch.length) problems.push(`${page.url}: no <link rel="apple-touch-icon">`);
    for (const l of icons) if (!/^\d+x\d+$/.test(attr(l, 'sizes') ?? '')) problems.push(`${page.url}: <link rel="icon" href="${attr(l, 'href')}"> has no sizes`);
    for (const l of [...icons, ...touch]) if (!resolveBuilt(attr(l, 'href') ?? '')) problems.push(`${page.url}: icon ${attr(l, 'href')} is not a built file`);
  }
}

export function run() {
  const problems = [];
  let files = 0;
  // every file of dist/: text with the full list, everything else (latin1) with STRINGS
  walk(DIST, (file, rel) => {
    files += 1;
    if (wpFileName(rel)) problems.push(`dist/${rel}: WordPress style file name`);
    if (rel === '_redirects') scan('dist/_redirects (targets only)', fs.readFileSync(file, 'utf8').split('\n').map((l) => l.trim().split(/\s+/).slice(1).join(' ')).join('\n'), problems);
    else if (TEXT.test(file) || rel === '_headers') {
      const body = fs.readFileSync(file, 'utf8');
      scan(`dist/${rel}`, body, problems);
      if (GENERATOR.test(body)) problems.push(`dist/${rel}: <meta name="generator">`);
    } else scan(`dist/${rel}`, fs.readFileSync(file).toString('latin1'), problems, [STRINGS]);
  }, SKIP_PRERENDER);
  checkIcons(problems);
  // sources
  walk(path.join(ROOT, 'src'), (file, rel) => {
    if (!TEXT.test(file) || /\.(jpg|png)$/.test(file)) return;
    files += 1;
    scan(`src/${rel}`, fs.readFileSync(file, 'utf8'), problems);
  });
  walk(path.join(ROOT, 'public'), (file, rel) => {
    if (wpFileName(rel)) problems.push(`public/${rel}: WordPress style file name`);
    if (TEXT.test(file) || rel === '_headers') { files += 1; scan(`public/${rel}`, fs.readFileSync(file, 'utf8'), problems); }
  });
  for (const dir of ['tools', 'test']) {
    walk(path.join(ROOT, dir), (file, rel) => {
      files += 1;
      scan(`${dir}/${rel}`, fs.readFileSync(file, 'utf8'), problems, [STRINGS]);
    }, (rel, e) => (dir === 'tools' && rel === 'checks/wp.mjs') || (!e.isDirectory() && !TEXT.test(rel)));
  }
  return { problems, note: `${files} files scanned` };
}

if (isMain(import.meta.url)) { const { problems, note } = run(); process.exit(report('wp', problems, note)); }
