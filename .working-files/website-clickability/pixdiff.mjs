const PW = '/Users/timo.alts/dev/astro-conversion-kit/node_modules/playwright/index.mjs';
const { chromium } = await import(PW);
const { PNG } = await import('/Users/timo.alts/dev/bike-one-shop/website/node_modules/pngjs/lib/png.js');
const b = await chromium.launch({ channel: 'chrome' });
for (const [w, url] of [[1440, '/'], [390, '/'], [1440, '/ueber-uns/'], [390, '/ueber-uns/']]) {
  const shots = [];
  for (const port of [4321, 4323]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.route('**/*', (r) => r.request().url().startsWith(`http://localhost:${port}`) ? r.continue() : r.abort());
    await page.goto(`http://localhost:${port}${url}`, { waitUntil: 'load' }); await page.waitForTimeout(500);
    shots.push(PNG.sync.read(await page.screenshot())); await ctx.close();
  }
  let d = 0; for (let i = 0; i < shots[0].data.length; i++) if (shots[0].data[i] !== shots[1].data[i]) d++;
  console.log(w, url, 'differing channel values:', d, 'of', shots[0].data.length);
}
await b.close();
