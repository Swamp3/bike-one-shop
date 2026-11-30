import { launchers, abortForeign, applyHeaders, BASE } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/browser.mjs';
const L = await launchers(); const b = await L.chrome();
for (const wait of [100, 1500]) for (const withHdr of [true, false]) {
  const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  if (withHdr) { await applyHeaders(page); } await abortForeign(page);
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(wait);
  await page.locator('footer a', { hasText: 'Impressum' }).click();
  await page.waitForTimeout(2500);
  console.log('wait', wait, 'headers', withHdr, '->', page.url());
}
await b.close();
