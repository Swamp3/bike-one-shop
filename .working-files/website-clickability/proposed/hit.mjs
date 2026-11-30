// Check `hit`: a pointer reaches every control, in Chrome and WebKit, at 1440 and 390 (decision d90).
//  - hit test: on every page, every visible link, button, summary and form control is the top-most element at the centre
//    of its first box (document.elementFromPoint). A hero photo, a shade or any overlay that sits on top of a control and
//    swallows its clicks fails here; Tab and Enter, `focus()` and a screen reader do not notice such an overlay, so the other checks stay green.
//    At 390 the menu is opened first, so its links are tested too. The skip link is exempt (off screen until focused).
//  - click test: the primary calls to action really navigate when clicked (1440, mouse) and tapped (390, touch context):
//    home hero "Termin buchen" and "Zum Shop", header "Shop" and "Termin buchen", footer "Termin buchen" and "Shop".
//    "Shop" must make exactly one request, to SHOP_URL; that request, like every other non-local one, is aborted
//    (abortForeign is registered last), so nothing leaves the machine.
import { isMain, nativePages, report, SHOP } from '../lib/dist.mjs';
import { abortForeign, applyHeaders, BASE, launchers, needServer } from '../lib/browser.mjs';

const CONTROLS = 'a[href], button, summary, input:not([type=hidden]), select, textarea, [role=button]';

/** For each visible control (inside `scope` if given): is it the top-most element at its centre? Returns the ones that are covered. */
const covered = (page, scope = '') => page.evaluate(([sel, scope]) => {
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    if (scope && !el.closest(scope)) continue;
    if (el.classList.contains('skip-link') || !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = [...el.getClientRects()].find((b) => b.width > 0 && b.height > 0);
    if (!r) continue;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (top && (top === el || el.contains(top))) continue;
    const cs = top && getComputedStyle(top);
    const name = (e) => `<${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}>`;
    out.push(`${name(el)} "${(el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}" is covered by ${top ? `${name(top)} (position ${cs.position}, z-index ${cs.zIndex}, pointer-events ${cs.pointerEvents})` : 'nothing (outside the page)'}`);
  }
  return out;
}, [CONTROLS, scope]);

const CTAS = [
  { name: 'home hero "Termin buchen"', url: '/', css: '.hero a:has-text("Termin buchen")', to: '/termin-buchen/' },
  { name: 'home hero "Zum Shop"', url: '/', css: '.hero a:has-text("Zum Shop")', shop: true },
  { name: 'header "Termin buchen"', url: '/service/', css: 'header nav a:has-text("Termin buchen")', to: '/termin-buchen/', menu: true },
  { name: 'header "Shop"', url: '/service/', css: 'header nav a.shop', shop: true, menu: true },
  { name: 'footer "Termin buchen" button', url: '/service/', css: 'footer a.btn', to: '/termin-buchen/' },
  { name: 'footer "Shop"', url: '/service/', css: 'footer a:text-is("Shop")', shop: true },
];

export async function run() {
  await needServer();
  const problems = [];
  const launch = await launchers();
  let tested = 0;
  let clicks = 0;
  for (const bname of ['chrome', 'webkit']) {
    const browser = await launch[bname]();
    for (const width of [1440, 390]) {
      const touch = width === 390;
      const context = await browser.newContext({ viewport: { width, height: 844 }, ...(touch ? { hasTouch: true, isMobile: true } : {}) });
      const page = await context.newPage();
      const foreign = [];
      page.on('request', (r) => { if (!r.url().startsWith(BASE)) foreign.push(r.url()); });
      await applyHeaders(page);
      await abortForeign(page);
      const openMenu = async () => { if (touch && !(await page.evaluate(() => document.querySelector('#site-nav').matches(':popover-open')))) await page.locator('.menu-btn').click(); };

      for (const p of nativePages()) {
        await page.goto(`${BASE}${p.url}`, { waitUntil: 'load' });
        await page.waitForTimeout(150);
        for (const line of await covered(page)) problems.push(`${bname} ${width} ${p.url}: ${line}`);
        if (touch) { await openMenu(); for (const line of await covered(page, '#site-nav')) problems.push(`${bname} ${width} ${p.url} (menu open): ${line}`); }
        tested += await page.locator(CONTROLS).count();
      }

      if (bname === 'chrome' && !touch) { // again while the hero film plays: its layer must not take the clicks either
        await page.goto(`${BASE}/`, { waitUntil: 'load' });
        await page.waitForFunction(() => document.querySelector('.hero-video')?.classList.contains('is-playing'), null, { timeout: 15000 }).catch(() => problems.push('chrome 1440 /: the hero film did not start, so it was not hit-tested while playing'));
        for (const line of await covered(page)) problems.push(`chrome 1440 / (film playing): ${line}`);
      }

      for (const cta of CTAS) {
        await page.goto(`${BASE}${cta.url}`, { waitUntil: 'load' });
        if (cta.menu) await openMenu();
        const at = (msg) => problems.push(`${bname} ${width} ${cta.name}: ${msg}`);
        foreign.length = 0;
        const requests = [];
        const onReq = (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) requests.push(r.url()); };
        page.on('request', onReq);
        try {
          const target = page.locator(cta.css).first();
          if (touch) await target.tap({ timeout: 3000 }); else await target.click({ timeout: 3000 });
          clicks += 1;
          if (cta.shop) {
            for (let i = 0; i < 20 && !requests.some((u) => u === SHOP); i += 1) await page.waitForTimeout(100);
            if (!requests.includes(SHOP)) at(`the click made no navigation request to ${SHOP} (${requests.join(', ') || 'none'})`);
            if (foreign.some((u) => u !== SHOP)) at(`unexpected non-local request: ${foreign.find((u) => u !== SHOP)}`);
          } else {
            await page.waitForURL(`${BASE}${cta.to}`, { timeout: 3000 }).catch(() => at(`the click did not lead to ${cta.to} (page is ${page.url().replace(BASE, '')})`));
          }
        } catch (e) { at(`cannot be ${touch ? 'tapped' : 'clicked'}: ${e.message.split('\n').find((l) => /intercepts|Timeout|not visible|outside/.test(l))?.replace(/\x1b\[[0-9;]*m/g, '').trim() ?? e.message.split('\n')[0]}`); }
        page.off('request', onReq);
      }
      await context.close();
    }
    await browser.close();
  }
  return { problems, note: `${tested} controls hit-tested on ${nativePages().length} pages x 1440, 390 x chrome, webkit; ${clicks} calls to action clicked or tapped` };
}

if (isMain(import.meta.url)) { const { problems, note } = await run(); process.exit(report('hit', problems, note)); }
