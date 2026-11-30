import fs from 'node:fs';
const BASE = 'http://localhost:4321';
const recs = []; const foreign = [];
for (const f of fs.readdirSync(process.argv[2]||'out').filter((f) => f.endsWith('.json'))) { const j = JSON.parse(fs.readFileSync((process.argv[2]||'out') + '/' + f, 'utf8')); recs.push(...j.results); foreign.push(...j.foreignAttempts); }
const expectOf = (r) => {
  const href = r.href;
  if (r.cls.includes('skip-link')) return { kind: 'hash', hash: '#main' };
  if (r.tag === 'a' && href !== null) {
    if (href.startsWith('mailto:') || href.startsWith('tel:')) return { kind: 'extern-scheme' };
    if (/^https?:/.test(href) && !href.startsWith(BASE)) return { kind: 'external', url: href };
    const u = new URL(href, BASE + r.page);
    if (u.hash && u.pathname === r.page) return { kind: 'hash', hash: u.hash };
    return { kind: 'internal', path: u.pathname + (u.hash || '') };
  }
  if (r.cls.includes('menu-btn')) return { kind: 'menu' };
  if (r.cls.includes('hero-toggle')) return { kind: 'toggle' };
  if (r.text && r.cls === 'btn btn--ghost' && r.tag === 'button') return { kind: 'embed' };
  return { kind: 'other' };
};
function verdict(r, how) {
  const a = r.acts[how]; if (!a) return null;
  const e = expectOf(r);
  if (a.err) return { ok: false, why: 'click did not happen: ' + a.err };
  const u = new URL(a.after.url, BASE);
  switch (e.kind) {
    case 'internal': { const want = new URL(e.path, BASE); return u.pathname === want.pathname ? (a.status && a.status >= 400 ? { ok: false, why: `status ${a.status}` } : { ok: true }) : { ok: false, why: `no navigation (stayed on ${u.pathname}${u.hash})` }; }
    case 'hash': return a.after.hash === e.hash ? { ok: true } : { ok: false, why: `hash is ${a.after.hash || '(none)'} expected ${e.hash}` };
    case 'external': return a.foreign.some((x) => x.startsWith(e.url.replace(/\/$/, ''))) || a.navs.some((x) => x.startsWith(e.url.replace(/\/$/, ''))) ? { ok: true } : (a.popups.length ? { ok: true, note: 'popup' } : { ok: false, why: 'no navigation request to ' + e.url });
    case 'extern-scheme': return { ok: u.pathname === r.page || true, note: 'no page navigation, handler is the OS' };
    case 'menu': return a.after.navOpen === true || a.before.navOpen === true ? { ok: true } : { ok: false, why: 'menu did not open' };
    case 'toggle': return a.after.toggleLabel !== a.before.toggleLabel ? { ok: true } : { ok: false, why: 'label unchanged' };
    case 'embed': return a.after.iframes > a.before.iframes ? { ok: true } : { ok: false, why: 'no iframe inserted' };
    default: return { ok: false, why: 'no expectation known: ' + JSON.stringify(a.after) };
  }
}
const fails = []; const okCount = {}; const notes = [];
for (const r of recs) {
  const key = `${r.browser}/${r.mode}/${r.width}`;
  if (r.skip) continue;
  const tag = `${r.page} | ${r.tag} "${r.text}"${r.href ? ' -> ' + r.href : ''}`;
  const cov = r.hit && r.hit.center !== 'ok' && !r.cls.includes('skip-link') && r.tag !== 'video' ? r.hit.center : null;
  const corners = r.hit ? ['tl', 'tr', 'bl', 'br'].filter((k) => r.hit[k] !== 'ok') : [];
  const vs = {};
  for (const how of Object.keys(r.acts || {})) vs[how] = verdict(r, how);
  const bad = cov || Object.values(vs).some((v) => v && !v.ok);
  if (bad) fails.push({ key, tag, cov, corners, vs, r });
  else { okCount[`${r.page}|${key}`] = (okCount[`${r.page}|${key}`] || 0) + 1; if (corners.length) notes.push(`${key} ${tag} corners ${corners.join(',')} covered: ${r.hit[corners[0]]}`); }
}
console.log('controls recorded', recs.length, 'skipped hidden', recs.filter((r) => r.skip).length, 'failures', fails.length);
// group failures
const groups = {};
for (const f of fails) { const k = `${f.r.page} | ${f.r.tag} "${f.r.text}"${f.r.href ? ' -> ' + f.r.href : ''} | ${f.cov ? 'COVERED by ' + f.cov : ''} ${Object.entries(f.vs).filter(([, v]) => v && !v.ok).map(([h, v]) => h + ': ' + v.why).join('; ')}`; (groups[k] ||= new Set()).add(f.key); }
for (const [k, v] of Object.entries(groups)) console.log(`FAIL [${[...v].join(' ')}] ${k}`);
console.log('--- corner-only notes (center fine)'); for (const n of [...new Set(notes)].slice(0, 40)) console.log(n);
// per page OK counts
const per = {};
for (const [k, n] of Object.entries(okCount)) { const [pg, key] = k.split('|'); per[pg] ||= {}; per[pg][key] = n; }
console.log('--- OK counts per page (key = browser/mode/width)'); for (const [pg, o] of Object.entries(per)) console.log(pg, JSON.stringify(o));
console.log('--- foreign requests attempted (all aborted):'); const fc = {}; for (const f of foreign) fc[f.url] = (fc[f.url] || 0) + 1; console.log(JSON.stringify(fc, null, 1));
