import { launchers, abortForeign, applyHeaders, BASE } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/browser.mjs';
import { nativePages } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/dist.mjs';
const L = await launchers();
for (const [bn, key] of [['chrome', 'Tab'], ['webkit', 'Alt+Tab']]) {
  const b = await L[bn](); const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await applyHeaders(page); await abortForeign(page); const bad = []; let ok = 0;
  for (const p of nativePages()) {
    await page.goto(BASE + p.url, { waitUntil: 'load' }); await page.waitForTimeout(200);
    await page.keyboard.press(key);
    const vis = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { cls: a.className, top: r.top, left: r.left }; });
    await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const res = await page.evaluate(() => ({ hash: location.hash, main: !!document.getElementById('main'), active: document.activeElement?.id || document.activeElement?.tagName, scrollY }));
    (res.hash === '#main' && res.main && vis.cls.includes('skip-link') && vis.top >= 0 ? ok++ : bad.push(`${p.url} ${JSON.stringify({ vis, res })}`));
  }
  console.log(bn, 'skip link ok on', ok, 'of', nativePages().length, bad.join('\n'));
  await b.close();
}
