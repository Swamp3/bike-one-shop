import { launchers, abortForeign, applyHeaders, BASE } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/browser.mjs';
const L = await launchers(); const b = await L.webkit();
const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await applyHeaders(page); await abortForeign(page);
await page.goto(BASE + '/', { waitUntil: 'load' });
for (const t of [200, 1500, 4000]) {
  await page.waitForTimeout(t);
  console.log(t, JSON.stringify(await page.evaluate(() => { const b = document.querySelector('.hero-toggle'); const v = document.querySelector('.hero-video'); const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { hidden: b.hidden, rect: [r.left | 0, r.top | 0, r.width | 0, r.height | 0], top: top && top.tagName + '.' + top.className, playing: v.classList.contains('is-playing'), paused: v.paused, src: v.getAttribute('src'), scrollY, label: b.getAttribute('aria-label') }; })));
}
try { await page.locator('.hero-toggle').click({ timeout: 3000 }); console.log('click ok', await page.locator('.hero-toggle').getAttribute('aria-label')); } catch (e) { console.log('click FAIL', e.message.split('\n').slice(0, 5).join(' | ')); }
await page.evaluate(() => { document.querySelector('.hero-toggle').scrollIntoView({ block: 'center', behavior: 'instant' }); });
console.log(JSON.stringify(await page.evaluate(() => { const b = document.querySelector('.hero-toggle'); const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { rect: [r.left | 0, r.top | 0], top: top && top.tagName + '.' + top.className, scrollY, hidden: b.hidden }; })));
await b.close();
