# Stage 2 align notes: the shop looks like the website (owner decisions 2026-11-30)

Branch `website-import`, not pushed. Commits 413fd54 (sizes, radii, check), 51ba700 (headings, weights), 42cff3f (dark
footer and category bar, focus ring), 761bd69 (buttons, links), cf85172 (container, `ch`), 7fb3475 (touch targets).
Decisions: `design-system/docs/guidelines.md` 12a; measured differences before: `gap-analysis.md`.

## What changed

| Area | Now | How |
| --- | --- | --- |
| Type scale | Tailwind `text-xs` ... `text-6xl` are the tokens (`xs` `--text-1`, `sm` `--text-2`, `base`, `lg` `--text-7`, `xl` `--text-8`, `2xl` `--text-10`, `3xl` `--text-h2`, `4xl`+ `--text-h1`); body `--text-base` / 1.6 | `tailwind.config.js` `theme.fontSize` replaces Tailwind's scale; `text-bo-*` from the preset stay |
| Arbitrary sizes | one table, no page tweaks: up to 11px `--text-1`, 11.5 to 12.5px `--text-2`, 13 to 16px `--text-base`, 17-18 `--text-7`, 19-20 `--text-8`, 22 `--text-9`, 24 `--text-10`, 26-28 `--text-11`, larger `--text-h2`; Medusa `txt-*` replaced | 334 to 0 |
| Radii | `rounded`/`-sm`/`-md`/`-lg` = `--radius`, `-xl`/`-2xl`/`-3xl` = `--radius-lg`, `-full` = `--radius-pill`, `none` stays for resets; arbitrary up to 10px became `rounded` | 46 to 0 |
| Headings | base layer like the website: h1 `--text-h1`, h2 `--text-h2`, h3 `--text-9`, Space Grotesk 700, line height 1.15, balance, hyphens; size and weight classes removed from heading tags. Card/panel titles `text-bo-8` | Space Grotesk 600 no longer loaded |
| Weights | no 500 (font-medium became 600 or 700), no 800 (prices 700, as rendered before); every Space Grotesk text 700 | |
| Footer | dark chrome (shop and checkout): `--header-bg`, `.col-title` (Display 700 `--text-2`, uppercase, 0.14em, `--header-muted`), text `--header-text`, hours `--header-muted`, link rows 44px on touch | `touch:` screen = the website's touch media query |
| Category bar | dark chrome, the website menu link (Display 700 `--text-4`), current category `aria-current` with a 3px `--accent` bar, 44px rows | `CategoryBarLink` (client, `usePathname`) |
| Focus | global ring 3px `--focus`, offset 3px; `.dark` `--focus-on-dark`; light panels inside the dark header (`.light`: mobile menu, cart dropdown) red again | |
| Buttons | `.btn`, `.btn--ghost`, `.dark .btn--ghost` in `globals.css` (48px, Inter 700 `--text-base`, 2px border, `--radius`); every former dark `--ink` button is the primary, outlined ones ghost; ui `Button` primary/secondary use them | no label ends with a full stop (checked) |
| Links | `.link`: `--accent-strong`, underlined (0.15em offset), hover `--accent-strong-hover`; no more dashed or grey text links | |
| Width | one start edge (owner, variant B, after a06fcac/1ba4cac tried the website's container): `.page-gutter` = full width with the shop's gutter (1rem, from 48rem 1.5rem) for header bar (exactly `--header-h`), category bar, footer, checkout chrome and every page; nothing centred. Line lengths from the text blocks (lead 39em, prose 46rem). Measured logo = first category text = h1/breadcrumb = footer column x (24 from 768px, 16 below) on 10 pages at 1440/1024/768/390: `backend/apps/storefront/review/align/round3/start-edge-table.txt` | legal pages take the website's prose (46rem, h2 `--text-10`, `--ink`) |
| Check | `scripts/design.mjs` ratchets `fontSize` (`text-[..px]`, `txt-*`, CSS `font-size` numbers), `radius` (`rounded-[..]`, CSS `border-radius` numbers), `chWidth` (`60ch`); baseline 0 for all three; self-check cases in `check-design.mjs` | red proof: one `text-[12.5px] rounded-[7px] max-w-[60ch]` line fails with 3 counts + 3 "most" lines |
| Touch | 44px: header icon buttons, logo targets (48px), breadcrumbs, sort select, filter rows, swatches, cart quantity, checkout checkbox row, the closed mobile menu is `inert` | |

## Proof

Review server `next dev` on :8023 with `NEXT_DIST_DIR=.next-review` (the owner's :8000 untouched; it renders the new design, fetched only).
Chrome, reduced motion, every non-local request aborted (only `js.stripe.com` was attempted, on the checkout). Views: home, store, category
`rennraeder`, PDP `cervelo-r5`, Standorte, Kontakt, account login, cart (after add to cart), checkout address; 390 and 1440.

| Check | Before (127aa8c) | After |
| --- | --- | --- |
| horizontal scroll | 0 on all 18 | 0 on all 18 |
| text below `--text-1` (13.6px), distinct strings per view | 31 to 110 | 0 |
| visible text at weight 500 | up to 15 per view | 0 |
| first 12 Tab stops without a 2px+ ring | 4 to 12 per view (Chrome's 1px auto ring) | 0 |
| controls under 44px at 390 (excl. inline text links; after: also inert panels) | 18 to 59 (incl. the off-screen menu's links) | 1 (Kontakt: e-mail link alone in a prose paragraph); "Filter" measures 43.99 |
| axe colour-contrast | 0 | 0 |
| axe other | nested-interactive 1 (headless popover in the header) | same, unchanged |

Screenshots (git-ignored): `backend/apps/storefront/review/align/before-after/` (18), `website-vs-shop/` (home, legal, content at
390 and 1440; website from the owner's `astro dev` :4321, read only), raw files and `report.json` in `raw/`.

## Deviations from the decisions

- Product card titles: `--text-8` from `md`, `--text-base` in the two-column phone grid (20px wraps most names to three lines at 390).
- Product titles in cart lines and order lines: Display 700 at `--text-base`, not `--text-8` (a row with options, quantity and price).
- Card and panel titles that are h2 tags (checkout steps, order cards, filter panel) use `--text-8`, not `--text-h2`.
- Filter price "OK": ghost button 44px high with `--space-3` padding (the 48px recipe squeezes the inputs in the 270px sidebar).
- The small `AccountButton`/`AccountSecondaryButton` variant is 44px high.
- The radius table puts the old 10px option cards (shipping, payment, store select) on `--radius` (8px), not `--radius-lg`.
- Header and footer: full width with the shop's gutter, like every page (owner variant B); the website's sit in `--container`.
- Cart's section labels (LIEFERART, GUTSCHEINCODE, ZWISCHENSUMME) are not headings and keep their uppercase label style.

## Open

- Tokens proposed, not added (design-system untouched): `--radius-sm` (checkbox, swatch, badge; today they get `--radius`),
  `--shadow-overlay` and z steps for dropdowns and drawers (the shop uses Tailwind's `shadow-2xl`, `z-[60]`), and possibly a wide
  container if the owner ever wants listing pages capped.
- The English Medusa starter free-shipping popup (`free-shipping-price-nudge`, only with a free-shipping threshold) still has its own
  black/white styles and `outline-none` on its links; not touched.
- The product brand line is now the website's eyebrow (`.eyebrow`) on the product card, the product page and the cart line (a06fcac).
- `next lint`: the same 11 older errors (global-error.tsx, cart.ts, language-select), none added.
