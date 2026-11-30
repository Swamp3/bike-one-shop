// Check `hit`: a pointer reaches every control, in Chrome and WebKit, at 1440 and 390 (decision d92).
//  - hit test: on every page, every visible link, button, summary and form control is the top-most element at the centre of its
//    first box (document.elementFromPoint). A photo, shade or any overlay on top of a control swallows its clicks and taps; Tab and
//    Enter, focus() and screen readers do not notice, so the other checks stay green (the home hero buttons were dead this way, d91).
//    At 390 the menu is opened first, so its links are tested too; Chrome at 1440 is tested once more while the hero film plays.
//    The skip link is exempt (off screen until focused).
//  - click test: the primary calls to action navigate when clicked (1440, mouse) or tapped (390, touch context): home hero "Termin buchen"
//    and "Zum Shop", header "Termin buchen" and "Shop", footer "Termin buchen" and "Shop". "Shop" makes exactly one navigation request, to SHOP.
//  - mailto:, tel: and the Google Maps and Apple Maps route links are only hit-tested and href-validated, never clicked (they would open a
//    mail client, the phone or a maps app; the click test refuses any such href; decision d102).
//  - no request leaves the machine: every non-local request is aborted by the test (its abort route is registered last) and counted; one that
//    was not aborted fails the check.
import { isMain, nativePages, report, SHOP } from '../lib/dist.mjs';
import { applyHeaders, BASE, launchers, needServer } from '../lib/browser.mjs';
import { contactHrefProblem, notAborted, opensApp } from '../lib/hit.mjs';

const CONTROLS = 'a[href], button, summary, input:not([type=hidden]), select, textarea, [role=button]';

/** The visible controls (inside `scope` if given) that are not the top-most element at their centre, and how many were tested. */
const hitTest = (page, scope = '') => page.evaluate(([sel, within]) => {
  const bad = [];
  let tested = 0;
  const name = (e) => `<${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}>`;
  for (const el of document.querySelectorAll(sel)) {
    if ((within && !el.closest(within)) || el.classList.contains('skip-link') || !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = [...el.getClientRects()].find((b) => b.width > 0 && b.height > 0);
    if (!r) continue;
    tested += 1;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (top && (top === el || el.contains(top))) continue;
    const cs = top && getComputedStyle(top);
    bad.push(`${name(el)} "${(el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}" is covered by ${top ? `${name(top)} (position ${cs.position}, z-index ${cs.zIndex}, pointer-events ${cs.pointerEvents})` : 'nothing (outside the page)'}`);
  }
  return { bad, tested };
}, [CONTROLS, scope]);

const CTAS = [
  { name: 'home hero "Termin buchen"', url: '/', css: '.hero .cta-row a:has-text("Termin buchen")', to: '/termin-buchen/' },
  { name: 'home hero "Zum Shop"', url: '/', css: '.hero .cta-row a:has-text("Zum Shop")', shop: true },
  { name: 'header "Termin buchen"', url: '/service/', css: 'header nav a:has-text("Termin buchen")', to: '/termin-buchen/', menu: true },
  { name: 'header "Shop"', url: '/service/', css: 'header nav a.shop', shop: true, menu: true },
  { name: 'footer "Termin buchen" button', url: '/service/', css: 'footer a.btn', to: '/termin-buchen/' },
  { name: 'footer "Shop"', url: '/service/', css: 'footer a:text-is("Shop")', shop: true },
];

const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');

export async function run() {
  await needServer();
  const problems = [];
  const launch = await launchers();
  const pages = nativePages();
  let tested = 0;
  let clicks = 0;
  let contacts = 0;
  let aborted = 0;
  for (const bname of ['chrome', 'webkit']) {
    const browser = await launch[bname]();
    for (const width of [1440, 390]) {
      const touch = width === 390;
      const context = await browser.newContext({ viewport: { width, height: 844 }, ...(touch ? { hasTouch: true, isMobile: true } : {}) });
      const page = await context.newPage();
      const foreign = []; // every non-local request the page makes, and the ones our abort route (registered last) handled
      const failed = [];
      page.on('request', (r) => { if (!r.url().startsWith(BASE)) foreign.push(r.url()); });
      await applyHeaders(page);
      // not abortForeign(): WebKit emits no requestfailed for an aborted navigation, so the route itself is the proof of the abort
      await page.route((url) => !url.href.startsWith(BASE), (route) => { failed.push(route.request().url()); return route.abort(); });
      const openMenu = async () => { if (touch && !(await page.evaluate(() => document.querySelector('#site-nav').matches(':popover-open')))) await page.locator('.menu-btn').click(); };
      const test = async (label, scope) => { const r = await hitTest(page, scope); tested += r.tested; for (const line of r.bad) problems.push(`${bname} ${width} ${label}: ${line}`); };

      for (const p of pages) {
        await page.goto(`${BASE}${p.url}`, { waitUntil: 'load' });
        await page.waitForTimeout(150);
        await test(p.url);
        if (touch) { await openMenu(); await test(`${p.url} (menu open)`, '#site-nav'); }
        if (bname === 'chrome' && !touch) { // mailto:, tel: and maps links are validated here and nowhere clicked
          for (const href of await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')))) {
            if (!opensApp(href)) continue;
            contacts += 1;
            const bad = contactHrefProblem(href);
            if (bad) problems.push(`${p.url}: ${bad}`);
          }
        }
      }

      if (bname === 'chrome' && !touch) { // again while the hero film plays: its layer must not take the clicks either
        await page.goto(`${BASE}/`, { waitUntil: 'load' });
        await page.waitForFunction(() => document.querySelector('.hero-video')?.classList.contains('is-playing'), null, { timeout: 15000 }).catch(() => problems.push('chrome 1440 /: the hero film did not start, so it was not hit-tested while playing'));
        await test('/ (film playing)');
      }

      for (const cta of CTAS) {
        const at = (msg) => problems.push(`${bname} ${width} ${cta.name}: ${msg}`);
        await page.goto(`${BASE}${cta.url}`, { waitUntil: 'load' });
        if (cta.menu) await openMenu();
        const target = page.locator(cta.css).first();
        const href = await target.getAttribute('href', { timeout: 3000 }).catch(() => null);
        if (href === null) { at(`no such link (${cta.css})`); continue; }
        if (opensApp(href)) { at(`refused to click a link that opens another app: ${href}`); continue; }
        const navigations = [];
        const before = foreign.length;
        const onRequest = (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) navigations.push(r.url()); };
        page.on('request', onRequest);
        try {
          if (touch) await target.tap({ timeout: 3000 }); else await target.click({ timeout: 3000 });
          clicks += 1;
          if (cta.shop) {
            for (let i = 0; i < 20 && !navigations.includes(SHOP); i += 1) await page.waitForTimeout(100);
            await page.waitForTimeout(300);
            const toShop = navigations.filter((u) => u === SHOP).length;
            if (toShop !== 1) at(`${toShop} navigation requests to ${SHOP}, want 1 (${navigations.join(', ') || 'none'})`);
            const others = foreign.slice(before).filter((u) => u !== SHOP);
            if (others.length) at(`unexpected non-local request: ${others[0]}`);
          } else {
            await page.waitForURL(`${BASE}${cta.to}`, { timeout: 3000 }).catch(() => at(`the click did not lead to ${cta.to} (page is ${page.url().replace(BASE, '')})`));
          }
        } catch (e) { at(`cannot be ${touch ? 'tapped' : 'clicked'}: ${plain(e.message).split('\n').find((l) => /intercepts|Timeout|not visible|outside/.test(l))?.trim() ?? plain(e.message).split('\n')[0]}`); }
        page.off('request', onRequest);
      }

      await page.waitForTimeout(200); // let the last events arrive
      for (const url of notAborted(foreign, failed)) problems.push(`${bname} ${width}: a non-local request was not aborted by the test (it left the machine): ${url}`);
      aborted += failed.length;
      await context.close();
    }
    await browser.close();
  }
  return { problems, note: `${tested} controls hit-tested on ${pages.length} pages x 1440, 390 x chrome, webkit; ${clicks} calls to action clicked or tapped; ${contacts} mailto:, tel: and maps links validated, none clicked; ${aborted} non-local requests, all aborted` };
}

if (isMain(import.meta.url)) { const { problems, note } = await run(); process.exit(report('hit', problems, note)); }
