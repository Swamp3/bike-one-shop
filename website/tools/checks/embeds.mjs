// Check `embeds`: the click-to-load embeds under the real Content-Security-Policy of dist/_headers, in Chrome and WebKit.
// Every embed on every page that has one (the two booking pages, the JobRad calculator) is
// loaded three ways: mouse click, Enter and Space on the focused button. Before the click the page makes no non-local
// request; the click makes exactly one, to the embed's own host; no CSP violation; one iframe in the page, the gate is
// gone and the keyboard focus is on the iframe. Requests to other hosts are aborted, so nothing leaves the machine.
// The store map on Ueber uns (decision d102) is activated by click, Enter and Space at 1440, by a tap at 390 (touch), with
// reduced motion at both widths and three times from a store card before the load: before the click on "Karte laden" no non-local request and none of
// the lazily loaded files (lazyAssets: the Leaflet chunk and stylesheet), also not after a card asked for its store (that only
// focuses "Karte laden"; a click on a link in a card is not such a request); after it the Leaflet JS and CSS come from /_astro/,
// every non-local request goes to tile.openstreetmap.org and is aborted, no CSP error, no default marker image, both markers are
// focusable buttons in view, the focus is on the map, German control labels, the attribution links the OSM copyright page, with
// reduced motion no fade or zoom animation. A marker (click, Enter, Space, tap) and a card's "Auf der Karte zeigen" zoom to their
// store: centred (view and marker pixel), its popup open and inside the map, the tile holding it at zoom 16 asked for; "Reset" brings both markers back into view.
// The popup's Google and Apple route links are only href-validated, never followed (they can open an app); 44 px targets at 390.
import { isMain, lazyAssets, nativePages, report } from '../lib/dist.mjs';
import { abortForeign, applyHeaders, BASE, launchers, needServer } from '../lib/browser.mjs';
import { contactHrefProblem, opensApp } from '../lib/hit.mjs';
import { tileOf } from '../lib/tiles.mjs';

export async function run() {
  await needServer();
  const problems = [];
  const launch = await launchers();
  let tested = 0;
  const hosts = new Set();
  for (const bname of ['chrome', 'webkit']) {
    const browser = await launch[bname]();
    for (const p of nativePages()) {
      const count = await (async () => {
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const page = await context.newPage();
        await page.goto(`${BASE}${p.url}`, { waitUntil: 'load' });
        const n = await page.locator('[data-embed-load]').count();
        await context.close();
        return n;
      })();
      for (let index = 0; index < count; index += 1) {
        for (const how of ['click', 'Enter', 'Space']) {
          const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
          const page = await context.newPage();
          const at = (msg) => problems.push(`${bname} ${p.url} embed ${index + 1} (${how}): ${msg}`);
          const foreign = [];
          const aborted = [];
          const errors = [];
          page.on('request', (r) => { if (!r.url().startsWith(BASE)) foreign.push(r.url()); });
          page.on('requestfailed', (r) => { if (!r.url().startsWith(BASE)) aborted.push(r.url()); });
          page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
          page.on('pageerror', (e) => errors.push(e.message));
          await applyHeaders(page);
          await abortForeign(page);
          await page.goto(`${BASE}${p.url}`, { waitUntil: 'load' });
          await page.waitForLoadState('networkidle');
          if (foreign.length) at(`${foreign.length} non-local request(s) before the click: ${foreign[0]}`);
          const expected = await page.evaluate((i) => document.querySelectorAll('[data-embed] template')[i]?.content.querySelector('iframe')?.src, index);
          const button = page.locator('[data-embed-load]').nth(index);
          if (how === 'click') await button.click();
          else { await button.focus(); await page.keyboard.press(how); }
          await page.waitForTimeout(1200);
          tested += 1;
          if (!expected) { at('no iframe in the embed template'); await context.close(); continue; }
          hosts.add(new URL(expected).host);
          if (foreign.length !== 1) at(`${foreign.length} non-local requests after the activation (want exactly 1): ${foreign.join(', ')}`);
          else if (new URL(foreign[0]).host !== new URL(expected).host) at(`the request went to ${foreign[0]}, not to ${expected}`);
          if (foreign.some((u) => !aborted.includes(u))) at('a foreign request was not aborted by the test (it left the machine)');
          const bad = errors.filter((e) => /Content Security Policy|Refused to|violat/i.test(e));
          if (bad.length) at(`CSP error: ${bad[0].slice(0, 160)}`);
          const state = await page.evaluate((i) => {
            const box = document.querySelectorAll('[data-embed]')[i];
            return { iframes: document.querySelectorAll('iframe').length, gate: !!box.querySelector('.gate'), loaded: box.hasAttribute('data-loaded'), focus: document.activeElement?.tagName };
          }, index);
          if (state.iframes !== 1 || state.gate || !state.loaded) at(`page state after the activation: ${JSON.stringify(state)}`);
          if (state.focus !== 'IFRAME') at(`focus is on ${state.focus}, not on the iframe`);
          await context.close();
        }
      }
    }
    tested += await storeMap(browser, bname, problems);
    await browser.close();
  }
  return { problems, note: `${tested} activations (click, Enter, Space; the store map also tap at 390, reduced motion and from the store cards) in chrome and webkit, hosts ${[...hosts].join(', ')}, ${TILE_HOST}` };
}

const MAP_PAGE = '/ueber-uns/';
const TILE_HOST = 'tile.openstreetmap.org';
const STORE_ZOOM = 16;
const TILE = /^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/;

/** Activate a control the way `how` says: mouse click, Enter or Space on the focused control, or a tap. */
const activate = async (page, locator, how) => {
  if (how === 'tap') await locator.tap();
  else if (how === 'Enter' || how === 'Space') { await locator.focus(); await page.keyboard.press(how); }
  else await locator.click();
};

/** Where the markers are, relative to the map: [{ title, inside }] and the open popups' text. */
const view = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-map-canvas]');
  const canvas = el.getBoundingClientRect();
  const pins = [...document.querySelectorAll('[data-map] .store-pin')].map((p) => {
    const r = p.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    // dx, dy: the marker's point (the centre of its 44 px box) from the centre of the map, in px
    return { title: p.title, inside: x > canvas.left && x < canvas.right && y > canvas.top && y < canvas.bottom, dx: Math.round(x - (canvas.left + canvas.width / 2)), dy: Math.round(y - (canvas.top + canvas.height / 2)) };
  });
  const popups = [...document.querySelectorAll('[data-map] .leaflet-popup')];
  const within = (r) => r.top >= canvas.top && r.bottom <= canvas.bottom && r.left >= canvas.left && r.right <= canvas.right;
  return { pins, popups: popups.map((p) => p.textContent.replace(/\s+/g, ' ').trim()), popupInside: popups.every((p) => within(p.getBoundingClientRect())), view: el.dataset.view };
});

/** The store map, activated each way; returns the number of activations. */
async function storeMap(browser, bname, problems) {
  const lazy = new Set(lazyAssets().map((a) => a.url));
  if (![...lazy].some((u) => u.endsWith('.js')) || ![...lazy].some((u) => u.endsWith('.css'))) problems.push(`${MAP_PAGE} map: no lazily loaded JS and CSS in dist/_astro (${[...lazy].join(', ') || 'none'})`);
  let n = 0;
  // ctl: how the gate, the markers, "Reset" and the card button are worked; card: a store card asks for its store before the map is
  // loaded (it must not load it), then the visitor loads it
  const VARIANTS = [
    { ctl: 'click' }, { ctl: 'Enter' }, { ctl: 'Space' }, { ctl: 'click', still: true },
    { ctl: 'tap', narrow: true }, { ctl: 'tap', narrow: true, still: true },
    { ctl: 'click', card: 'area' }, { ctl: 'Enter', card: 'button' }, { ctl: 'tap', narrow: true, card: 'button' },
  ];
  for (const { ctl, narrow, still = false, card: cardFirst } of VARIANTS) {
    const touch = ctl === 'tap';
    const how = `${ctl} at ${narrow ? 390 : 1440}${still ? ', reduced motion' : ''}${cardFirst ? `, card ${cardFirst} before the load` : ''}`;
    const context = await browser.newContext({ viewport: narrow ? { width: 390, height: 844 } : { width: 1440, height: 900 }, ...(touch ? { hasTouch: true, isMobile: true } : {}), ...(still ? { reducedMotion: 'reduce' } : {}) });
    const page = await context.newPage();
    const at = (msg) => problems.push(`${bname} ${MAP_PAGE} map (${how}): ${msg}`);
    const foreign = [], aborted = [], local = [], errors = [];
    page.on('request', (r) => { if (!r.url().startsWith(BASE)) foreign.push(r.url()); else local.push(new URL(r.url()).pathname); });
    page.on('requestfailed', (r) => { if (!r.url().startsWith(BASE)) aborted.push(r.url()); });
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await applyHeaders(page);
    await abortForeign(page);
    await page.goto(`${BASE}${MAP_PAGE}`, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle');
    const stores = await page.$$eval('template[data-store]', (ts) => ts.map((t) => ({ id: t.dataset.store, lat: Number(t.dataset.lat), lng: Number(t.dataset.lng), title: t.dataset.title })));
    const nothingYet = (when) => {
      if (foreign.length) at(`${foreign.length} non-local request(s) ${when}: ${foreign[0]}`);
      const early = local.filter((p) => lazy.has(p));
      if (early.length) at(`lazily loaded file(s) requested ${when}: ${early.join(', ')}`);
    };
    nothingYet('before the activation');
    const load = page.locator('[data-map-load]');
    const card = (i) => page.locator('[data-store-card]').nth(i);

    // "the map shows store i": its popup is open, the tile holding it at zoom 16 was asked for, the other store is out of view
    // "the map shows store i": the settled view (moveend) is centred on it at zoom 16 (within 1e-4 degrees), its marker sits at the
    // centre of the map (3 px), its popup is open and inside the map, the tile holding it was asked for, the other store is out of view
    const shows = async (i, since, label) => {
      const s = stores[i];
      const want = tileOf(s.lat, s.lng, STORE_ZOOM);
      const url = `https://${TILE_HOST}/${want.z}/${want.x}/${want.y}.png`;
      const settled = (v) => { const [lat, lng, z] = (v.view ?? '').split(',').map(Number); return Math.abs(lat - s.lat) < 1e-4 && Math.abs(lng - s.lng) < 1e-4 && z === STORE_ZOOM; };
      let v;
      for (let t = 0; t < 50; t += 1) { v = await view(page); if (v.popups.length === 1 && v.popups[0].includes(s.title) && settled(v) && foreign.slice(since).includes(url)) break; await page.waitForTimeout(100); }
      await page.waitForTimeout(400); // nothing may move it after it settled (a popup that pans the map would)
      v = await view(page);
      const pin = v.pins.find((p) => p.title === s.title);
      if (!settled(v)) at(`${label}: the map centre and zoom are ${v.view}, want ${s.lat},${s.lng},${STORE_ZOOM}`);
      if (!pin || Math.abs(pin.dx) > 3 || Math.abs(pin.dy) > 3) at(`${label}: the marker of ${s.title} is ${pin ? `${pin.dx},${pin.dy} px` : 'missing'} from the centre of the map`);
      if (v.popups.length !== 1 || !v.popups[0].includes(s.title)) at(`${label}: the popup of ${s.title} is not open (${JSON.stringify(v.popups)})`);
      else if (!v.popupInside) at(`${label}: the popup of ${s.title} is cut off by the map's edge`);
      if (!foreign.slice(since).includes(url)) at(`${label}: tile ${want.z}/${want.x}/${want.y} of ${s.title} was not asked for`);
      if (v.pins.find((p) => p.title !== s.title)?.inside) at(`${label}: the other store is still in view at zoom ${STORE_ZOOM}`);
    };

    if (cardFirst === 'area') {
      // a click on the free area of card 1 asks for store 1; a click on a link of card 2 is that link's (prevented here), no request
      await card(0).locator('.hours').click();
      if (!(await load.evaluate((b) => b === document.activeElement))) at('the card did not hand the focus to "Karte laden"');
      await page.evaluate(() => addEventListener('click', (e) => e.preventDefault(), { capture: true, once: true }));
      await card(1).locator('a.btn').click();
      await page.waitForTimeout(500);
      nothingYet('after the card clicks, before "Karte laden"');
      if (!(await page.locator('[data-map] .gate').count())) at('the card loaded the map without the click on "Karte laden"');
      if (await load.count()) await activate(page, load, 'Enter'); // Chrome focused the clicked link: Enter there would follow it
    } else if (cardFirst === 'button') {
      await activate(page, card(1).locator('[data-show-store]'), ctl);
      if (!(await load.evaluate((b) => b === document.activeElement))) at('"Auf der Karte zeigen" did not hand the focus to "Karte laden"');
      await page.waitForTimeout(500);
      nothingYet('after "Auf der Karte zeigen", before "Karte laden"');
      if (!(await page.locator('[data-map] .gate').count())) at('"Auf der Karte zeigen" loaded the map without the click on "Karte laden"');
      if (await load.count()) await activate(page, load, touch ? 'tap' : 'Space');
    } else {
      if (touch) {
        const box = await load.boundingBox();
        if (!box || box.width < 44 || box.height < 44) at(`the gate button is ${box ? `${Math.round(box.width)}x${Math.round(box.height)}` : 'not visible'} (44 px at 390)`);
      }
      await activate(page, load, ctl);
    }
    n += 1;
    const pins = page.locator('[data-map] .store-pin');
    const ok = await pins.nth(stores.length - 1).waitFor({ timeout: 8000 }).then(() => true, () => false);
    await page.waitForTimeout(1200); // the first tiles are asked for
    if (!ok) { at('no map with the store markers after the activation'); await context.close(); continue; }
    const after = local.filter((p) => lazy.has(p));
    if (!after.some((p) => p.endsWith('.js')) || !after.some((p) => p.endsWith('.css'))) at(`the Leaflet JS and CSS did not come from /_astro/ (lazy files requested: ${after.join(', ') || 'none'})`);
    if (!foreign.some((u) => TILE.test(u))) at(`no tile was requested from ${TILE_HOST}`);

    if (cardFirst) await shows(cardFirst === 'area' ? 0 : 1, 0, 'the store the card asked for, right after the load');
    else {
      const state = await page.evaluate(() => {
        const box = document.querySelector('[data-map]');
        const canvas = box.querySelector('[data-map-canvas]');
        const credit = box.querySelector('.leaflet-control-attribution a[href="https://www.openstreetmap.org/copyright"]');
        return {
          gate: !!box.querySelector('.gate'), loaded: box.hasAttribute('data-loaded'),
          focus: document.activeElement === canvas, name: canvas.getAttribute('aria-label'),
          pins: [...box.querySelectorAll('.store-pin')].map((p) => `${p.getAttribute('role')} ${p.tabIndex} ${p.title}`),
          credit: credit?.textContent, zoomLabels: [...box.querySelectorAll('.leaflet-control-zoom a')].map((a) => a.getAttribute('aria-label')).join(),
          fade: canvas.classList.contains('leaflet-fade-anim'), zoom: !!canvas.querySelector('.leaflet-proxy'), // Leaflet creates its zoom proxy only with zoom animation
        };
      });
      if (state.gate || !state.loaded) at(`page state after the activation: ${JSON.stringify(state)}`);
      if (!state.focus) at('the focus is not on the map');
      if (!state.name) at('the map has no accessible name');
      if (state.pins.length !== stores.length || state.pins.some((p) => !/^button 0 BikeOne \S+/.test(p))) at(`markers are not ${stores.length} focusable buttons with a name: ${JSON.stringify(state.pins)}`);
      if (state.zoomLabels !== 'Vergrößern,Verkleinern') at(`zoom buttons are labelled ${state.zoomLabels}`);
      if (state.credit !== '© OpenStreetMap-Mitwirkende') at(`attribution is ${JSON.stringify(state.credit)}`);
      if (still === (state.fade || state.zoom)) at(`fade or zoom animation is ${state.fade || state.zoom ? 'on' : 'off'} (want ${still ? 'off with' : 'on without'} reduced motion)`);
      const first = await view(page);
      if (first.pins.some((p) => !p.inside)) at(`not every marker is in view after the load: ${JSON.stringify(first.pins)}`);

      // a marker zooms to its store and opens its popup: route links (never followed) and the booking link
      let since = foreign.length;
      await activate(page, pins.first(), ctl);
      await shows(0, since, 'marker');
      const links = await page.locator('[data-map] .leaflet-popup a[href]').evaluateAll((as) => as.map((a) => { const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), w: r.width, h: r.height, text: a.textContent.trim() }; }));
      const routes = links.filter((l) => opensApp(l.href));
      if (routes.length !== 2 || !routes.some((l) => l.href.startsWith('https://www.google.com/maps/')) || !routes.some((l) => l.href.startsWith('https://maps.apple.com/'))) at(`the popup has not one Google and one Apple route link: ${JSON.stringify(links)}`);
      for (const l of routes) { const bad = contactHrefProblem(l.href); if (bad) at(`popup: ${bad}`); }
      if (!links.some((l) => /^\/termin-buchen-[a-z]+\/$/.test(l.href))) at(`the popup has no booking link: ${JSON.stringify(links)}`);
      const close = await page.locator('[data-map] .leaflet-popup-close-button').getAttribute('aria-label', { timeout: 2000 }).catch(() => null);
      if (close !== 'Schließen') at(`the popup's close button is labelled ${JSON.stringify(close)}`);
      if (touch) for (const l of [...links, ...await page.locator('[data-map] .map-all').evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, text: b.textContent }; }))]) if (l.w < 44 || l.h < 44) at(`"${l.text}" is ${Math.round(l.w)}x${Math.round(l.h)} (44 px at 390)`);

      // "Reset" brings both back, the popup closes; its accessible name starts with its visible text
      const reset = page.locator('[data-map] .map-all');
      const label = await reset.evaluate((b) => [b.textContent, b.getAttribute('aria-label')]);
      if (label[0] !== 'Reset' || label[1] !== 'Reset: beide Standorte zeigen') at(`the reset control reads ${JSON.stringify(label)}`);
      await activate(page, reset, ctl);
      let v;
      for (let t = 0; t < 30; t += 1) { v = await view(page); if (!v.popups.length && v.pins.every((p) => p.inside)) break; await page.waitForTimeout(100); }
      if (v.popups.length || !v.pins.every((p) => p.inside)) at(`"Reset" did not show both stores: ${JSON.stringify(v)}`);

      // a click on the free area of the first card zooms to its store (only with a pointer: the button is the keyboard way)
      if (ctl === 'click' || ctl === 'tap') {
        since = foreign.length;
        await activate(page, card(0).locator('.hours'), ctl);
        await shows(0, since, 'card area');
      }

      // the card button of the second store zooms the loaded map to it
      since = foreign.length;
      await activate(page, card(1).locator('[data-show-store]'), ctl);
      await shows(1, since, '"Auf der Karte zeigen"');
    }
    const other = foreign.filter((u) => new URL(u).host !== TILE_HOST);
    if (other.length) at(`a request to a host other than ${TILE_HOST}: ${other[0]}`);
    if (local.some((p) => /marker-(icon|shadow)/.test(p))) at('a default Leaflet marker image was requested');
    for (const u of foreign) if (!aborted.includes(u)) { at(`a foreign request was not aborted by the test (it left the machine): ${u}`); break; }
    const bad = errors.filter((e) => /Content Security Policy|Refused to|violat/i.test(e));
    if (bad.length) at(`CSP error: ${bad[0].slice(0, 160)}`);
    await context.close();
  }
  return n;
}

if (isMain(import.meta.url)) { const { problems, note } = await run(); process.exit(report('embeds', problems, note)); }
