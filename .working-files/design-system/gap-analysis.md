# Website vs. shop: design differences and gaps in the guidelines (2026-11-30)

Measured on the running dev servers (website `astro dev` :4321, shop `next dev` :8000), Chrome 1440 and 390, computed styles of the home
page, Über uns and Service (website) and home, `/de/store`, `/de/standorte` (shop); screenshots in the session scratchpad
(`compare/`), not committed. Guidelines checked: `design-system/docs/guidelines.md` (1.2.0).

Two kinds of finding:
- **A. The shop breaks a rule the guidelines already state** (implementation gap, Stage 2.4+).
- **B. The guidelines have no rule** for something the shop needs (document gap). Most differences are B: the guidelines were written from the
  website, and the website has no commerce components.

## Measured differences

| Area | Website | Shop | Kind |
|---|---|---|---|
| Body text size | 16px dominant (Inter 400, line height 1.6) | 13–13.5px dominant on listing pages, 16px only in a few places; 17 distinct sizes from 10px to 46px, all arbitrary px (`text-[12.5px]`) | B (no rule for dense UI, no minimum size), A (sizes not from tokens) |
| Size scale | 12 sizes, all `--text-*` tokens (13.6 to 48px) | 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 17, 22, 30, 34, 46px | B + A (Stage 1b and 2.4 open) |
| Heading weight | Space Grotesk 700 everywhere | Space Grotesk 600 (h1–h3) and 500 (product titles, nav); 500 is not shipped, the browser synthesises it | B (doc says "700 Website, 600 unused (Shop)": contradicts the shop) |
| h1 | 48px / 700 / line height 1.15 | 46px hero, 34px listing, 30px Standorte, 600, line height 1.08 to 1.5 | B (no h1 sizes for app pages) |
| Section title (h2) | 38.4px | 22px ("Empfohlen für dich"), 17px ("Filter") | B |
| Radius | 3 values: 8px, 16px, 999px | 0 (hero buttons), 4, 7, 8, 9, 10, 12px, 50%, 9999px | A (tokens exist) + B (no radius for small controls: checkbox, swatch, input) |
| Container | 72rem (1152px), centred; logo and content aligned | full width 1440 with a 24px gutter; logo at 24px | B (no rule for wide commerce layouts) |
| Header | 64px, logo, 4 links Space Grotesk 700 16.8px, red "Shop" button | 68px, logo, search field, store picker, account and cart icon buttons; second white bar with category links in uppercase 14px | B (no recipe for search, icon button, store picker, category bar, cart) |
| Footer | dark chrome (`--header-bg`), column titles Space Grotesk 25.6px | light (`--surface`), column titles Inter 11px uppercase `--ink-faint`, 12.5px text | A (doc: "Fuß: `--header-bg`", "Kopf und Fuß immer dunkel") |
| Primary button | Inter 700 16px, 48px high, radius 8px, 2px border | hero: square corners (radius 0), 50px; labels end with a full stop ("Bikes entdecken."); "OK" filter button filled in `--ink` | A (radius) + B (sizes, icon button, dark fill, disabled/loading, no rule against the full stop) |
| Ghost button | 2px `--line-strong` / `--header-line-strong` | 1px white-ish border on the photo | A |
| Eyebrow | Space Grotesk 700, `--accent-strong` (light) or white on photo | `--accent` red on the photo, fails contrast (known, needs scrim) | A |
| Links in text | `--accent-strong`, underlined | "Mehr erfahren" in `--ink-muted` underlined 12.5px; "Mehr anzeigen (2)" red dashed underline | A + B (no rule for meta links, "show more") |
| Cards | `--surface`, 1px `--line`, radius 16px, padding `--space-5`, title 21.6px | product card radius 12px, 1px border, image on `--surface-2`, title 15px Display 500 | B (no product card recipe) |
| Shadows | none (one inset bar) | none visible on these pages; dropdowns and drawers not measured | B (dropdown, drawer, modal need elevation) |
| Icons | one icon (pause) | 15+ icons (search, pin, user, cart, USP tiles, accordion +/−) | B (doc: "choose a library when a third icon is needed": that point is reached) |
| Street | Rheinstraße 16 | Rheinstr. 16 (footer) | being fixed by the business-data work |

## Gaps in the guidelines (B), by priority

1. **Type scale for app UI.** Roles exist only for content pages (h1, h2, lead, text). Missing: page title of an app page, section title,
   product title, price (normal, "ab", sale), meta line (PAngV "inkl. MwSt., zzgl. Versand"), filter and form labels, navigation, breadcrumbs,
   badge, helper text; a minimum size (proposal: nothing under `--text-1`, 13.6px; 10–12px today); whether the shop's base text is 16px like the
   website or a denser 15px; a Tailwind mapping so the shop uses `text-*` tokens instead of `text-[12.5px]`. Depends on Stage 1b (11 to 7 sizes).
2. **One heading weight.** Decide 700 (website) or 600 (shop) for Space Grotesk, and drop 500. Today the doc and the shop disagree.
3. **Layout width.** One container (72rem) or a second wide container for listing pages (proposal: `--container-wide`, about 90rem, with the
   same gutters), plus grid rules (product grid columns per breakpoint, gaps from `--space-*`).
4. **Commerce components** (no recipe at all): product card, price block, colour swatch, filter panel (accordion, checkbox list with counts,
   price range), sort select, breadcrumbs, pagination or "mehr anzeigen", quantity stepper, cart line and cart drawer, checkout steps, order
   summary, store picker, search field with suggestions, USP tile with icon, toast or alert, modal or drawer, empty state, loading skeleton,
   badges (Sale, Neu, availability: `--ok`/`--wait` exist).
5. **Form field: from "vorgeschlagen" to decision.** The shop has forms (login, checkout, filters, newsletter). Also missing: checkbox, radio,
   select, error token (open point 5), disabled state.
6. **Header and footer of an app.** The dark chrome recipe covers the website header only. Missing: shop header (search, icon buttons,
   store picker, cart count), second navigation bar (light or dark?), mega menu, mobile shop header. Footer: the rule says dark; the shop is
   light. Either the shop follows the rule or the rule allows a light app footer (owner).
7. **Buttons.** Sizes (small, default, large), icon button (44px target), filled dark button (`--ink`), full-width button (add to cart),
   disabled and loading states, label rule (no full stop, one to three words; the doc has "one to three words" but not the full stop).
8. **Radius for small parts.** Checkbox, swatch, badge, input inside a group: today 4, 7, 9, 10px. Proposal: one `--radius-sm` (4px) or use
   `--radius`.
9. **Elevation.** "No shadows" fits the website; the shop needs a layer for dropdowns, drawers, modals. Proposal: one `--shadow-overlay`
   token plus `--z-overlay`/`--z-modal` (the five z steps have no place for them).
10. **Icons.** Pick one library (the shop uses Medusa icons today), size (16/20/24), stroke, colour (`currentColor`), labels.
11. **Motion.** Only opacity and one speed; the shop opens dropdowns and drawers. Add a fast duration and a slide rule, reduced motion as today.
12. **Breakpoints.** The doc names 48rem; the shop uses Tailwind's own set. Name the shared set or accept two.
13. **Product images.** Background, `object-fit: contain`, aspect ratio, number of views; the image rules cover photos only.
14. **Prices and numbers.** Format is "vorgeschlagen" (open point 6); prices need the PAngV rules in the component (base price, VAT note,
   strike price only with a real previous price).

## Implementation gaps in the shop (A), for Stage 2.4+

- Footer light instead of dark chrome.
- Arbitrary px font sizes and radii instead of tokens (the design check ratchet counts colours, not sizes or radii yet).
- Square hero buttons, 1px ghost border, labels with a full stop.
- Heading weight 600/500 against the doc's 700; 500 not shipped (the known "font-medium renders 400" issue is the same root).
- Eyebrow on the hero without enough contrast (known, needs scrim).
- Meta links in `--ink-muted`.

## Proposed order
1. Owner decisions (below), then update the guidelines (sections 2, 4, 6 and a new "Shop" section) as design-system 1.3.0, with the new tokens
   (`--container-wide`, `--radius-sm`, `--shadow-overlay`, z steps, a fast motion duration, error colour) and their pairs.
2. Stage 1b (type scale) together with the shop scale, so both apps share one scale; Tailwind preset maps `text-*`, `rounded-*`,
   `shadow-*` to tokens.
3. Shop Stage 2.4+: footer, header bar, buttons, sizes, radii, weights; extend the shop design check (sizes and radii ratchet like the colours).
4. Side-by-side screenshots of both sites as the proof.

## Owner decisions needed
1. Shop footer: dark like the website (current rule) or light?
2. Shop base text: 16px like the website, or denser (15px) on listing and checkout pages?
3. Heading weight: Space Grotesk 700 everywhere (website) or 600 everywhere?
4. Listing pages: full width (today) or the website's 72rem, or a second, wider container?
5. Category bar under the shop header: light (today) or dark like the header?

## Owner answers (2026-11-30)
1. Shop footer dark like the website.
2. Same base text as the website (16px, same scale); adjust later if too big.
3. Headings as equal as possible: Space Grotesk 700 in both.
4. Listing pages full width.
5. Category bar under the header: dark.
Recorded in `design-system/docs/guidelines.md`, section 12a. The website side is the owner's own work.
