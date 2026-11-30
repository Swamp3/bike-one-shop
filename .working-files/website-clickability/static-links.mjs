// Static link audit: every href of every page of dist/, resolved against the local review server (never an external host).
import fs from 'node:fs';
import { nativePages } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/dist.mjs';
import { parse } from '/Users/timo.alts/dev/bike-one-shop/website/node_modules/parse5/dist/index.js';
const BASE = 'http://localhost:4321';
const walk = (n, f) => { f(n); (n.childNodes || []).forEach((c) => walk(c, f)); if (n.content) walk(n.content, f); };
const attr = (n, k) => n.attrs?.find((a) => a.name === k)?.value;
const text = (n) => { let s = ''; walk(n, (x) => { if (x.nodeName === '#text') s += x.value; }); return s.replace(/\s+/g, ' ').trim(); };
const stores = ['oldenburg', 'osnabrueck'].map((s) => JSON.parse(fs.readFileSync(`/Users/timo.alts/dev/bike-one-shop/website/src/content/stores/${s}.json`, 'utf8')));
console.log('store data:', stores.map((s) => `${s.name} tel ${s.phoneTel} (${s.phone}) mail ${s.email}`).join(' || '));
const ids = {}; const htmlOf = {};
for (const p of nativePages()) { htmlOf[p.url] = fs.readFileSync(p.file, 'utf8'); ids[p.url] = new Set([...htmlOf[p.url].matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])); }
const cache = {}; const problems = []; const ext = {}; let total = 0, okc = 0;
for (const p of nativePages()) {
  const doc = parse(htmlOf[p.url]); const links = [];
  walk(doc, (n) => { if (n.nodeName === 'a' && attr(n, 'href') !== undefined) links.push({ href: attr(n, 'href'), target: attr(n, 'target'), rel: attr(n, 'rel'), text: text(n) || attr(n, 'aria-label') || '(img)' }); });
  for (const l of links) {
    total++;
    const h = l.href; const tag = `${p.url} "${l.text.slice(0, 30)}" -> ${h}`;
    if (h === '' || h === '#') { problems.push(`EMPTY/# href: ${tag}`); continue; }
    if (h.startsWith('mailto:') || h.startsWith('tel:')) {
      const known = stores.some((s) => h === `mailto:${s.email}` || h === `tel:${s.phoneTel}`) || h === 'mailto:info@bike-one.de' || h === 'tel:+4944198489483';
      if (!known) problems.push(`mailto/tel not in the store data: ${tag}`); else okc++; continue; }
    if (/^https?:\/\//.test(h)) { (ext[h] ||= []).push(p.url); if (l.target === '_blank' && !/noopener/.test(l.rel || '') ) problems.push(`target=_blank without rel=noopener: ${tag}`); okc++; continue; }
    if (l.target === '_blank' && !/noopener/.test(l.rel || '')) problems.push(`target=_blank without noopener: ${tag}`);
    const u = new URL(h, BASE + p.url);
    const path = u.pathname;
    if (!cache[path]) { const r = await fetch(BASE + path, { redirect: 'manual' }); cache[path] = { status: r.status, loc: r.headers.get('location') }; }
    const c = cache[path];
    if (c.status !== 200) { problems.push(`status ${c.status}${c.loc ? ' -> ' + c.loc : ''}: ${tag}`); continue; }
    if (u.hash) { const t = ids[path] || (htmlOf[path] ? null : null); if (t && !t.has(u.hash.slice(1))) { problems.push(`anchor target missing: ${tag}`); continue; } if (!t) { const html = await (await fetch(BASE + path)).text(); if (!html.includes(`id="${u.hash.slice(1)}"`)) { problems.push(`anchor target missing: ${tag}`); continue; } } }
    okc++;
  }
}
console.log(`links ${total}, fine ${okc}, problems ${problems.length}`); problems.forEach((x) => console.log(' ', x));
console.log('external hrefs (never requested):'); for (const [h, pgs] of Object.entries(ext)) console.log(' ', h, 'on', [...new Set(pgs)].length, 'pages');
