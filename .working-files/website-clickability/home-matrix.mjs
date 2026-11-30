import { launchers, abortForeign, applyHeaders, BASE } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/browser.mjs';
const L = await launchers();
const rows = [];
const css = process.argv[2] || '';
for (const bn of ['chrome', 'webkit']) {
  const b = await L[bn]();
  for (const w of [1440, 768, 390]) for (const motion of ['no-preference', 'reduce']) for (const input of ['mouse', 'keyboard', 'touch']) for (const timing of ['DOMContentLoaded', 'after-load', 'film-playing']) {
    if (timing === 'film-playing' && !(bn === 'chrome' && w >= 768 && motion === 'no-preference' && input === 'mouse')) continue;
    if (timing === 'film-playing' && w === 768) continue;
    const ctx = await b.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 844 }, reducedMotion: motion, ...(input === 'touch' ? { hasTouch: true, isMobile: true } : {}) });
    const page = await ctx.newPage();
    await applyHeaders(page); await abortForeign(page);
    const foreign = []; page.on('request', (r) => { if (!r.url().startsWith(BASE)) foreign.push(r.url()); });
    await page.goto(BASE + '/', { waitUntil: timing === 'DOMContentLoaded' ? 'domcontentloaded' : 'load' });
    if (css) await page.addStyleTag({ content: css });
    if (timing === 'film-playing') await page.waitForFunction(() => document.querySelector('.hero-video')?.classList.contains('is-playing'), null, { timeout: 15000 }).catch(() => {});
    else if (timing === 'after-load') await page.waitForTimeout(800);
    const playing = await page.evaluate(() => document.querySelector('.hero-video')?.classList.contains('is-playing'));
    const targets = { 'hero Termin buchen': '.hero a.btn:not(.btn--ghost)', 'hero Zum Shop': '.hero a.btn--ghost', 'header Shop': 'header a.shop', 'footer Termin buchen': 'footer a.btn' };
    for (const [name, sel] of Object.entries(targets)) {
      if (name === 'header Shop' && w < 768) continue;
      const top = await page.evaluate((sel) => { const el = document.querySelector(sel); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t === el || el.contains(t) ? 'TOP' : 'COVERED ' + t.tagName.toLowerCase() + '.' + t.className; }, sel);
      let result;
      const before = page.url(); const f0 = foreign.length;
      try {
        if (input === 'mouse') await page.locator(sel).first().click({ timeout: 2500 });
        else if (input === 'touch') await page.locator(sel).first().tap({ timeout: 2500 });
        else { // keyboard: Tab until the element has focus, Enter
          await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
          let ok = false;
          for (let i = 0; i < 40 && !ok; i++) { await page.keyboard.press(bn === 'webkit' ? 'Alt+Tab' : 'Tab'); ok = await page.evaluate((s) => document.activeElement === document.querySelector(s), sel); }
          if (!ok) throw new Error('Tab never reached it');
          await page.keyboard.press('Enter');
        }
        await page.waitForTimeout(300);
        result = page.url() !== before ? 'nav ' + page.url().replace(BASE, '') : (foreign.length > f0 ? 'nav-request ' + foreign[foreign.length - 1] + ' (aborted)' : 'NO EFFECT');
      } catch (e) { result = 'FAIL ' + e.message.split('\n').filter((l) => /intercept|Tab never|Timeout/.test(l))[0]?.trim().slice(0, 90); }
      rows.push(`${bn} ${w} ${motion} ${input} ${timing}${playing ? '(film on)' : ''} | ${name} | hit ${top} | ${result}`);
      if (page.url() !== before) await page.goto(BASE + '/', { waitUntil: 'load' }).then(async () => { if (css) await page.addStyleTag({ content: css }); });
    }
    await ctx.close();
  }
  await b.close();
}
console.log(rows.join('\n'));
