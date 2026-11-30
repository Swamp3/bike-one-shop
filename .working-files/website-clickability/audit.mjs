// Read-only audit: every control of every page, hit-test + real click + raw mouse click + keyboard.
// usage: node audit.mjs <chrome|webkit> <mouse|touch> <out.json> [widths=1440,390] [pageFilter]
import fs from 'node:fs';
import { launchers, abortForeign, applyHeaders, BASE } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/browser.mjs';
import { nativePages } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/dist.mjs';

const [, , browserName = 'chrome', mode = 'mouse', outFile = 'out.json', widthsArg = '1440,390', filter = ''] = process.argv;
const widths = widthsArg.split(',').map(Number);
const SEL = 'a[href], button, summary, [role=button], input, select, textarea, [tabindex]';
const [shardK, shardN] = (process.env.SHARD || '0/1').split('/').map(Number);
const pages = nativePages().filter((p) => !filter || (filter.startsWith('=') ? p.url === filter.slice(1) : p.url.includes(filter))).filter((_, i) => i % shardN === shardK);
const results = [];
const foreignAttempts = [];

const L = await launchers();
const browser = await L[browserName]();

const describe = `(t) => { if (!t) return 'null'; const cs = getComputedStyle(t); return t.tagName.toLowerCase() + (t.id ? '#' + t.id : '') + (t.className && typeof t.className === 'string' ? '.' + t.className.trim().split(/\\s+/).join('.') : '') + ' [pos=' + cs.position + ' z=' + cs.zIndex + ' pe=' + cs.pointerEvents + ']'; }`;

async function enumerate(page) {
  return page.evaluate(({ SEL }) => {
    const out = [];
    document.querySelectorAll(SEL).forEach((el, i) => {
      el.setAttribute('data-audit', String(i));
      const r = el.getBoundingClientRect();
      out.push({
        i, tag: el.tagName.toLowerCase(), type: el.getAttribute('type'),
        text: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 50),
        href: el.getAttribute('href'), target: el.getAttribute('target'), rel: el.getAttribute('rel'),
        tabindex: el.getAttribute('tabindex'), popovertarget: el.getAttribute('popovertarget'), cls: el.className && typeof el.className === 'string' ? el.className : '',
        inNav: !!el.closest('#site-nav'), inHeader: !!el.closest('header'), inFooter: !!el.closest('footer'), inHero: !!el.closest('.hero'),
        visible: el.checkVisibility({ checkVisibilityCSS: true }) && r.width > 0 && r.height > 0,
        w: Math.round(r.width), h: Math.round(r.height),
        disabled: el.disabled || el.getAttribute('aria-disabled') === 'true',
      });
    });
    return out;
  }, { SEL });
}

async function hitTest(page, i) {
  return page.evaluate(`(() => {
    const describe = ${describe};
    const el = document.querySelector('[data-audit="${i}"]');
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const rects = [...el.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    const r = rects[0] || el.getBoundingClientRect();
    const pts = { center: [r.left + r.width / 2, r.top + r.height / 2] };
    const inset = Math.min(3, r.width / 4, r.height / 4);
    pts.tl = [r.left + inset, r.top + inset]; pts.tr = [r.right - inset, r.top + inset]; pts.bl = [r.left + inset, r.bottom - inset]; pts.br = [r.right - inset, r.bottom - inset];
    const res = {};
    for (const [k, [x, y]] of Object.entries(pts)) {
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) { res[k] = 'offscreen'; continue; }
      const t = document.elementFromPoint(x, y);
      res[k] = t && (t === el || el.contains(t)) ? 'ok' : describe(t);
    }
    return res;
  })()`);
}

function watch(page, ctxinfo) {
  const state = { navs: [], foreign: [], popups: [], errors: [], mainStatus: null };
  page.on('request', (r) => {
    if (!r.url().startsWith(BASE)) { state.foreign.push(r.url()); foreignAttempts.push({ ...ctxinfo, url: r.url() }); }
    else if (r.isNavigationRequest() && r.frame() === page.mainFrame()) state.navs.push(r.url());
  });
  page.on('response', (r) => { if (r.request().isNavigationRequest() && r.request().frame() === page.mainFrame()) state.mainStatus = r.status(); });
  page.on('pageerror', (e) => state.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') state.errors.push('console: ' + m.text().slice(0, 200)); });
  page.context().on('page', (p) => { if (p !== page) state.popups.push(p.url()); });
  return state;
}

async function snapshot(page) {
  return page.evaluate(() => ({
    url: location.href, hash: location.hash, scrollY: Math.round(scrollY),
    navOpen: document.querySelector('#site-nav')?.matches(':popover-open') ?? null,
    iframes: document.querySelectorAll('iframe').length,
    toggleLabel: document.querySelector('.hero-toggle')?.getAttribute('aria-label') ?? null,
    active: document.activeElement ? document.activeElement.tagName.toLowerCase() + '.' + (document.activeElement.className || '') : null,
  })).catch(() => null);
}

async function openMenuIfNeeded(page, width, c) {
  if (c.inNav && width < 768) {
    const open = await page.evaluate(() => document.querySelector('#site-nav').matches(':popover-open'));
    if (!open) await page.locator('.menu-btn').click({ timeout: 3000 }).catch(() => {});
  }
}

async function fresh(page, url, width, c) {
  await page.goto(BASE + url, { waitUntil: 'load' });
  await page.evaluate(({ SEL }) => document.querySelectorAll(SEL).forEach((el, i) => el.setAttribute('data-audit', String(i))), { SEL });
  if (c) await openMenuIfNeeded(page, width, c);
}

async function act(page, state, how, i) {
  const loc = page.locator(`[data-audit="${i}"]`);
  const before = await snapshot(page);
  state.navs.length = 0; state.foreign.length = 0; state.popups.length = 0; state.errors.length = 0; state.mainStatus = null;
  const href = await loc.getAttribute('href', { timeout: 1000 }).catch(() => null);
  const tgt = await loc.getAttribute('target', { timeout: 1000 }).catch(() => null);
  let err = null;
  try {
    if (how === 'click') await loc.click({ timeout: 3000 });
    else if (how === 'tap') await loc.tap({ timeout: 3000 });
    else if (how === 'mouse') {
      const box = await page.evaluate(`(() => { const el = document.querySelector('[data-audit="${i}"]'); el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}); const r=[...el.getClientRects()].find(r=>r.width>0&&r.height>0)||el.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; })()`);
      await page.mouse.click(box[0], box[1]);
    } else if (how === 'enter' || how === 'space') {
      await loc.focus({ timeout: 3000 });
      await page.keyboard.press(how === 'enter' ? 'Enter' : 'Space');
    }
  } catch (e) { err = e.message.split('\n').filter((l) => l.trim()).slice(0, 4).join(' | ').slice(0, 400); }
  await page.waitForTimeout(250);
  // a navigation may take longer than 250 ms on a loaded machine: poll up to 3 s for a URL change when the link goes to another page
  if (!err && href && !href.startsWith('#') && !/^(mailto|tel):/.test(href) && !/^https?:/.test(href) && !tgt) {
    for (let k = 0; k < 30 && page.url() === before.url; k += 1) await page.waitForTimeout(100);
  } else if (!err && /^https?:/.test(href || '')) {
    for (let k = 0; k < 30 && !state.foreign.length; k += 1) await page.waitForTimeout(100);
  }
  const after = await snapshot(page);
  return { err, before, after, navs: [...state.navs], foreign: [...state.foreign], popups: [...state.popups], errors: [...state.errors], status: state.mainStatus };
}

const howList = mode === 'touch' ? ['tap'] : ['click', 'mouse', 'enter'];

for (const width of widths) {
  const ctxOpts = mode === 'touch' ? { viewport: { width, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width, height: width >= 1000 ? 900 : 844 } };
  const context = await browser.newContext(ctxOpts);
  let page, state;
  // Chrome keeps a page that clicked a mailto: or tel: link from navigating again (external protocol handling): use a new page after such a click
  const mk = async () => { page = await context.newPage(); await applyHeaders(page); await abortForeign(page); state = watch(page, { browser: browserName, mode, width }); };
  await mk();
  for (const p of pages) {
    process.stderr.write(`${browserName} ${mode} ${width} ${p.url}\n`);
    await fresh(page, p.url, width);
    // wait out the idle hero start so hit tests see the "film playing" state at 1440
    await page.waitForTimeout(700);
    const controls = await enumerate(page);
    for (const c of controls) {
      const rec = { browser: browserName, mode, width, page: p.url, ...c };
      await fresh(page, p.url, width, c);
      await page.waitForTimeout(120);
      const nowVisible = await page.evaluate((i) => document.querySelector(`[data-audit="${i}"]`).checkVisibility({ checkVisibilityCSS: true }), c.i);
      rec.visibleNow = nowVisible;
      if (!c.visible && !nowVisible) { rec.skip = 'hidden'; results.push(rec); continue; }
      rec.hit = await hitTest(page, c.i);
      const sk = c.cls.includes('skip-link');
      rec.acts = {};
      if (c.tabindex === '-1' && c.tag === 'video') { results.push(rec); continue; }
      // owner rule: never activate mailto:/tel: (they open the mail client or the phone app); hit-test and href only
      if (/^(mailto|tel):/.test(c.href || '')) { rec.skipAct = 'mailto/tel: hit-test and href only, never activated'; results.push(rec); continue; }
      const hows = sk ? ['enter'] : (c.tag === 'button' && mode !== 'touch' ? [...howList, 'space'] : howList);
      for (const how of hows) {
        if (how !== hows[0]) { await fresh(page, p.url, width, c); await page.waitForTimeout(120); }
        rec.acts[how] = await act(page, state, how, c.i);
        if (/^(mailto|tel):/.test(c.href || '')) { await page.close(); await mk(); }
      }
      results.push(rec);
    }
    fs.writeFileSync(outFile, JSON.stringify({ results, foreignAttempts }, null, 1));
  }
  await context.close();
}
fs.writeFileSync(outFile, JSON.stringify({ results, foreignAttempts }, null, 1));
await browser.close();
console.error('done', results.length);
