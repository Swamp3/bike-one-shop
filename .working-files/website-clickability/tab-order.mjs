import { launchers, abortForeign, applyHeaders, BASE } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/browser.mjs';
import { nativePages } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/dist.mjs';
const L = await launchers();
const SEL = 'a[href], button, summary, input:not([type=hidden]), select, textarea, [role=button], [tabindex]:not([tabindex="-1"])';
for (const [bn, key] of [['chrome', 'Tab'], ['webkit', 'Alt+Tab'], ['webkit', 'Tab']]) {
  const b = await L[bn](); let missing = 0, total = 0, pages = 0; const msgs = [];
  for (const width of [1440, 390]) {
    const page = await (await b.newContext({ viewport: { width, height: 844 } })).newPage();
    await applyHeaders(page); await abortForeign(page);
    for (const p of nativePages()) {
      await page.goto(BASE + p.url, { waitUntil: 'load' }); await page.waitForTimeout(150);
      const want = await page.evaluate((sel) => { document.querySelectorAll(sel).forEach((e, i) => e.setAttribute('data-t', i)); return [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility({ checkVisibilityCSS: true }) || e.classList.contains('skip-link')).map((e) => ({ i: e.getAttribute('data-t'), t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 25), href: e.getAttribute('href') })); }, SEL);
      const got = new Set();
      for (let n = 0; n < 160; n++) { await page.keyboard.press(key); const i = await page.evaluate(() => document.activeElement?.getAttribute?.('data-t') ?? null); if (i === null) break; if (got.has(i) && got.size > 3 && n > want.length + 5) break; got.add(i); }
      pages++; total += want.length;
      const miss = want.filter((w) => !got.has(w.i)); missing += miss.length;
      if (miss.length && msgs.length < 6) msgs.push(`${width} ${p.url}: unreached ${miss.slice(0, 4).map((m) => `${m.t}->${m.href}`).join('; ')}`);
    }
  }
  console.log(`${bn} key=${key}: ${pages} page-widths, ${total} visible tabbable controls, ${missing} not reached by ${key}`); msgs.forEach((m) => console.log('   ', m));
  await b.close();
}
