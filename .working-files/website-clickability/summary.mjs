import fs from 'node:fs';
const recs = [];
for (const d of ['out-chrome', 'out-webkit']) for (const f of fs.readdirSync(d).filter((f) => f.endsWith('.json'))) recs.push(...JSON.parse(fs.readFileSync(`${d}/${f}`, 'utf8')).results);
const pages = [...new Set(recs.map((r) => r.page))].sort();
console.log('page | visible controls @1440 / @390 (incl. menu links at 390, hero video excluded) | mailto/tel (hit+href only) | fully PASS chrome+webkit | FAIL');
for (const p of pages) {
  const row = [];
  for (const w of [1440, 390]) {
    const rs = recs.filter((r) => r.page === p && r.width === w && r.browser === 'chrome' && r.mode === 'mouse' && !r.skip && r.tag !== 'video');
    row.push(rs.length);
  }
  const mt = recs.filter((r) => r.page === p && r.width === 1440 && r.browser === 'chrome' && /^(mailto|tel):/.test(r.href || '')).length;
  // failures: hit not ok or any act with error / no effect, ignoring skip link offscreen, video, mailto/tel, webkit hero-toggle timing artefact
  const bad = new Set();
  for (const r of recs.filter((r) => r.page === p && !r.skip && r.tag !== 'video' && !r.cls.includes('skip-link') && !/^(mailto|tel):/.test(r.href || ''))) {
    const cov = r.hit && r.hit.center !== 'ok';
    const err = Object.values(r.acts || {}).some((a) => a.err);
    if (cov || err) bad.add(`${r.text || r.href} (${r.browser}/${r.mode}/${r.width}${cov ? ' covered by ' + r.hit.center.split(' ')[0] : ' click error'})`);
  }
  console.log(`${p.slice(0, 40)} | ${row[0]} / ${row[1]} | ${mt} | ${bad.size ? '' : 'all'} | ${[...bad].join('; ')}`);
}
