// usage: node probe-port.mjs <port> <chrome|webkit> [extraCss]   -- hit test + click of the home hero CTAs, only local traffic
const PW = '/Users/timo.alts/dev/astro-conversion-kit/node_modules/playwright/index.mjs';
const { chromium, webkit } = await import(PW);
const [port, which = 'chrome', css = ''] = process.argv.slice(2);
const BASE = `http://localhost:${port}`;
const b = which === 'chrome' ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();
for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]]) {
  const page = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await page.route('**/*', (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + '/', { waitUntil: 'load' });
  if (css) await page.addStyleTag({ content: css });
  await page.waitForTimeout(800);
  const res = await page.evaluate(() => [...document.querySelectorAll('.hero a')].map((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return `${el.textContent.trim()}: ${t === el || el.contains(t) ? 'TOP' : 'COVERED by ' + t.tagName + '.' + t.className}`; }));
  let click;
  try { await page.locator('.hero a', { hasText: 'Termin buchen' }).click({ timeout: 3000 }); click = 'click ok -> ' + page.url(); } catch (e) { click = 'click FAIL (' + e.message.split('\n').find((l) => /intercepts|waiting/.test(l))?.trim().slice(0, 140) + ')'; }
  console.log(which, w, res.join(' | '), '||', click);
}
await b.close();
