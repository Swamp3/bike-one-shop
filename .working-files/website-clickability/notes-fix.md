# Fix notes: dead hero buttons (d91 to d93)

Commits on `website-import` (not pushed):
- eb2f7c3 fix: the home hero photo no longer covers the Termin buchen and Zum Shop buttons (d91)
- 43f3677 feat: check hit, a pointer must reach every control in Chrome and WebKit (d92)
- 895fe9d feat: the ui check walks the keyboard path in WebKit too (d93)

## CSS
- `src/pages/index.astro`: added `.hero :global(.bg-pic) { z-index: -2; }` after `.hero :global(.bg)` (one-line comment why).
- `src/pages/ueber-uns.astro`: added `.banner :global(.bg-pic) { z-index: -2; }` (same reason).
- Other layers reviewed, none covers a control: hero shade (::after, z-index -1), hero film (-2), pause button (z 2, a control), Embed .gate
  (holds its own button) and iframe, sticky header (z 50), open menu popover, skip link (z 100, off screen). No stretched links, no other
  ::before/::after overlays. 404 and booking pages have no overlay. The `hit` check confirms it on all 16 pages.
- Visual: full-page screenshots at 1440 and 390 of 9 pages before/after. Each page/width matched the old build bit for bit in at least one run;
  the rest differs only by run-to-run render jitter that also occurs between two runs of the same build (max 1 of 255 at 1440 on home, up to 12 on
  Ueber uns / home 390 in a few pixels). Looked at review/stage7/home-1440.png and home-390.png: unchanged.

## hit check (tools/checks/hit.mjs, helpers tools/lib/hit.mjs, test/hit.test.mjs)
Review of the candidate: kept the hit test and CTA list; changed (1) tested count comes from the controls actually tested, (2) mailto/tel
href validation (only href, never clicked) plus a guard that refuses to click any app-opening href, (3) every non-local request counted and
must have been aborted, (4) CTA selectors scoped (.hero .cta-row), (5) shop click must produce exactly one navigation request to SHOP.
Own abort route registered last instead of abortForeign: WebKit emits no `requestfailed` for an aborted navigation (found when my first
version reported the shop request as "not aborted" in WebKit), so the route handler itself is the proof of the abort.
Result: 1787 controls, 24 CTA clicks/taps, 81 mailto/tel links validated, 12 non-local requests (3 shop clicks x 4 contexts), all aborted.
Runtime about 25 s (dev and release).

## Red proofs (real tree, rebuilt each time, restored afterwards)
1. `.hero :global(.bg-pic)` z-index line removed: 18 failures, e.g. `<a.btn> "Termin buchen" is covered by <picture.bg-pic> (position absolute,
   z-index auto ...)`, same for "Zum Shop", Chrome and WebKit, 1440 and 390, also with the film playing; plus click/tap timeouts for both buttons.
2. `.hero::after` at z-index 1: 18 failures, "covered by <section.hero.dark>".
3. `.nav-link.shop { pointer-events: none }`: header Shop covered by `<li>` on every page in both browsers, header Shop click/tap fails.
4. ui WebKit block: wrong selector gives "Alt+Tab does not reach the hero Termin buchen button, or Enter on it does not open /termin-buchen/".

## ui (d93)
WebKit at 1440 on home: Alt+Tab walk (skip link first, ring on every stop, no trap), then Enter on the hero Termin buchen. Plain Tab does not
focus links in WebKit; Alt+Tab does. ui went from about 25 s to about 36 s.

## Docs
README, CLAUDE.md, AGENTS.md (11 checks, hit, ui WebKit), docs/plan.md (eleven checks, d91 to d93), docs/redesign.md, docs/TODO.md (real
Safari/iOS touch, feed XML viewer CSP console errors, `Prefetch request denied: URL must be secure` on http://localhost only).

## Not checked / risks
- Real Safari, real iOS and Android touch, real devices, the live site: not tested (Playwright's WebKit is not Safari).
- Firefox not run (does not start on this machine).
- `hit` uses 3 s timeouts for click and tap: one verify run (during which the machine stalled for several minutes) failed `ui` and `hit` with a
  Playwright timeout on `.menu-btn`; both passed on rerun without changes. A stalled machine can make it flaky.
- elementFromPoint tests the centre of the first box only; a control covered only at its edge would pass.
- No request to a third party and no mailto/tel activation happened.
