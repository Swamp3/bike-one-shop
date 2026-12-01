# PLAN.md

Single source of truth for build-phase work. See `planning/ROADMAP.md` for
the original phase overview (phases 1-5 = planning, done). This file
tracks phases 6+ (actual implementation), which had zero code before this
milestone — the repo previously contained only planning docs and static
HTML wireframes.

## Current milestone: Walking-skeleton dev environment

Goal: get from "no code" to "the app builds/runs locally" — a Medusa.js
v2 backend and a Next.js storefront, wired together, booting via Docker
Compose, satisfying the repo's own exit bar (build cleanly, dev server
starts, one smoke-test path works end to end).

Explicitly OUT of scope for this milestone (tracked as later milestones
below): the custom Medusa modules from `planning/5-Database_Schema/schema-design.md`
(`product-brand`, `store-profile`, `tridata-stock-snapshot`,
`saved-payment-instrument`, `order-fulfillment-extension`,
`tridata-sync`), the real TriCon SOAP integration (mocked only),
SumUp payment provider, Click & Collect checkout flow, auth flows,
GDPR/legal features, CI/CD, hosting. Those need dedicated follow-up
milestones once the skeleton is running.

**Actual layout note:** the official `create-medusa-app --with-nextjs-starter`
generator produces a turborepo monorepo, not the flat `backend/` +
`storefront/` layout originally sketched below. Real layout:
- `backend/` — turborepo root (npm workspaces, `apps/**`)
  - `backend/apps/backend` — the Medusa v2 API server
  - `backend/apps/storefront` — the Next.js storefront
- `docker-compose.yml` — Postgres 16 + Redis 7, at repo root

Run everything from `backend/` via turbo: `npm run dev` (both apps),
`npm run backend:dev` / `npm run storefront:dev` (one at a time),
`npm run build` (both), see root `backend/package.json` scripts.

### Task 1 — Docker Compose foundation (Postgres + Redis)
Status: **done**

- `docker-compose.yml` at repo root, Postgres 16 + Redis 7 with
  healthchecks, matching `planning/3-Architecture_Tech_Stack/local-dev-setup.md`
  credentials (medusa/medusa/medusa).
- Verified: `docker compose up -d postgres redis` → both containers
  reach `healthy` status.
- Deviation from the original local-dev-setup.md compose file: that doc
  also containerized `medusa-backend`/`medusa-worker`. This milestone
  runs those via `npm run dev` on the host instead (matches the doc's
  own note that "Next.js runs outside this compose file for now") —
  containerizing the Medusa app itself is left for a later
  deploy/staging milestone, not needed for local dev.

### Task 2 — Medusa v2 backend scaffold
Status: **done**

- Scaffolded via `npx create-medusa-app@latest backend --db-url ... --with-nextjs-starter`
  (non-interactively; `--with-nextjs-starter` avoids an inquirer prompt
  that hangs with no TTY). Lives at `backend/apps/backend`.
- Migrations ran cleanly against the Task 1 Postgres container (148
  tables) and demo data was auto-seeded (regions, a stock location,
  products, inventory).
- Verified: `npm run backend:dev` (from `backend/`) boots
  `medusa develop`, server ready on port 9000, `GET /health` → 200,
  `GET /store/regions` (with publishable key) returns seeded data.
- Verified: `npm run build` (Medusa production build: backend + admin
  dashboard) completes successfully, no errors.
- Note: dev/build logs show `redisUrl not found. A fake redis instance
  will be used.` even though `REDIS_URL` is set in `apps/backend/.env`
  pointing at the Task 1 Redis container — cosmetic for local dev (an
  in-memory fallback works fine at this scale) but worth checking
  against the pinned Medusa version if it matters later (e.g. before
  running multiple backend instances).

### Task 3 — Next.js storefront scaffold
Status: **mostly done — one known issue**

- Scaffolded automatically alongside Task 2 (`--with-nextjs-starter`).
  Lives at `backend/apps/storefront`. Auto-generated `.env.local` with a
  working publishable API key already pointed at `http://localhost:9000`.
- Verified: `npm run storefront:dev` (from `backend/`) boots
  `next dev --turbopack` on port 8000, and `GET /` (redirects to
  `/dk`, the seeded default region) renders 200 with real product data
  fetched from the backend Store API — confirms CORS/wiring is correct
  end-to-end. No errors in either app's dev logs during this test.
- **Known issue, not resolved this session:** `npm run build` (Next.js
  production build) fails during static export of Next's own
  auto-generated `/404`/`/500` error pages (not any of our real
  `[countryCode]/...` app routes) with `TypeError: Cannot read
  properties of null (reading 'useContext')` (seen as a different but
  related "Minified React error #31" on the originally-scaffolded
  Next.js patch, 15.5.24). Tried and did not fix: bumping Next.js to
  15.5.26, reverting back to 15.5.24, adding a `global-error.tsx` root
  boundary (a real Next.js App Router best-practice that was missing —
  kept regardless since it's correct either way). The failure is
  isolated to Next's internal legacy error-page prerendering in this
  npm-workspaces monorepo layout, not to any BikeOne code — `next dev`
  is fully unaffected. Needs either a working GitHub-issue-informed fix
  (no web access in this session to search Next.js's tracker) or an
  upstream Next.js patch. **Follow-up task, not a blocker for the
  walking-skeleton bar** since dev mode is the primary smoke-test path
  and it fully works.
- **Fixed 2026-10-29.** Root cause: two React copies. The backend/admin
  needs React 18, which npm hoists to `backend/node_modules`; the
  storefront has React 19 (and Next.js) nested in its own
  `node_modules`, but Next's dependency `styled-jsx` was hoisted to the
  root and so resolved React 18. Next renders the pages-router error
  pages through styled-jsx's registry, so `/404` ran hooks against the
  wrong React (null dispatcher -> `useContext` of null). Confirmed by
  giving the storefront a local styled-jsx copy (build passes).
  `transpilePackages` doesn't help, since Next loads styled-jsx through
  its own require hook. Fix: `apps/storefront/scripts/ensure-local-styled-jsx.js`,
  run as `prebuild`/`prestart`, copies styled-jsx into the storefront's
  `node_modules` when the hoisted copy resolves a different React
  (idempotent, survives `npm install`). Verified: `npm run build` from
  `backend/` builds all apps; `next start` serves `/`, `/de`,
  `/de/store` with 200 and unknown routes with 404. Note: the build
  prerenders from the Store API, so the backend must be running during
  `next build`.
- Out of scope (unchanged): custom BikeOne design system / wireframe
  integration — wireframes in `wireframes/` are the reference for that
  later work, not wired in yet.

### Task 4 — Wire-up + smoke test + docs
Status: **done** (with the Task 3 build caveat noted above)

- Verified backend + storefront running together locally, storefront
  fetching real product/region data from the backend Store API, no
  CORS errors.
- Updated root `README.md` with the real repo layout and bring-up
  steps.
- `.env`/`.env.local` are gitignored (root `.gitignore`, ported from
  the scaffold, already covers `**/.env` and `**/.env.local`); no
  secrets committed. `apps/backend/.env` has scaffold-default dev-only
  secrets (`JWT_SECRET=supersecret` etc.) — fine for local dev, must be
  rotated before any shared/deployed environment.

## Next milestone (in progress): Core commerce data model

Implement the custom Medusa modules and module links from
`planning/5-Database_Schema/schema-design.md` (brand, store-profile,
order-fulfillment-extension/Click&Collect, saved-payment-instrument),
seed sample BikeOne catalog data, and start wiring the storefront pages
against the real wireframes in `wireframes/`.

**Storefront page-by-page redesign: done (Tasks 7-11).** Every page in
the "custom storefront" sub-thread kicked off in Task 7 now matches its
wireframe: homepage/chrome, category/collection/search listing, product
detail, cart/checkout, account, and Click & Collect store selection. The
custom-modules half of this milestone (brand, store-profile,
order-fulfillment-extension, saved-payment-instrument, tridata-sync) is
still not started — see Task 5/6 and "Later milestones" below.

- **Seed data — started.** `initial-data-seed.ts` now seeds 4 real bikes
  (Trek Domane SL 6, Cervélo Áspero-5, Factor Ostro VAM, Specialized
  Stumpjumper) across 3 categories (Road/Gravel/Mountain Bikes, plus an
  empty Accessories category) with Frame Size (S/M/L/XL) variants and
  realistic EUR/USD pricing. Verified end-to-end: fresh `make reset-db`
  migrates clean, `GET /store/products` returns all 4 with correct
  collection/category/variant/price data, and the storefront renders
  them at `/dk`.
  - **Brand is a stand-in, not the real thing.** The schema design calls
    for a dedicated `product-brand` custom module (see the table above).
    That doesn't exist yet, so each bike's brand is a native Medusa
    **Collection** (Trek/Cervélo/Factor/Specialized) instead — enough
    for brand pages/filtering to work today, but it should be replaced
    once the real `product-brand` module lands (migrate `collection_id`
    → the new module's link).
  - Still only 4 products (one per brand, no variety within a brand,
    no accessories) — fine as a smoke-test catalog, not representative
    volume. Expanding it can happen alongside or after the real brand
    module.

### Task 5 — SumUp payment provider: prepared, pending sandbox credentials
Status: **prepared, not activated**

- Installed the **official** `@sumup/medusa-plugin` (npm, maintained by
  SumUp — confirmed by inspecting the published package, not just its
  docs) into `backend/apps/backend`, rather than hand-rolling a custom
  `AbstractPaymentProvider`. It supports Hosted Checkout, the Payment
  Widget, refunds via SumUp Transactions, and Medusa's built-in payment
  webhook route.
- Registered in `medusa-config.ts`, but **only conditionally**: the
  plugin/provider entries are only added when both `SUMUP_API_KEY` and
  `SUMUP_MERCHANT_CODE` are set. The plugin's own `validateOptions()`
  throws on boot if either is missing, so without this guard the server
  wouldn't start at all until credentials exist. Verified both states
  directly: with the vars empty, `make dev` boots clean (current
  state); with fake placeholder values set, `GET
  /admin/payments/payment-providers` returned `pp_sumup_sumup` as
  registered and enabled, then removed the fake values again — so
  dropping the real sandbox credentials into `.env` needs no further
  code changes to activate it.
- Env vars added to `.env.template` (all empty/placeholder for now):
  `SUMUP_API_KEY`, `SUMUP_MERCHANT_CODE`, `SUMUP_CHECKOUT_MODE`
  (defaults to `hosted`), `MEDUSA_BACKEND_URL`, `STOREFRONT_URL`.
- **Webhook authenticity (reviewed 2026-09-28, re-checked 2026-11-17, closed in code pending sandbox confirmation).**
  SumUp documents no webhook signature, so there is nothing to verify by signing
  (https://developer.sumup.com/online-payments/webhooks/ says to confirm by calling
  the API). The installed plugin (v0.1.0, `getWebhookActionAndData`) never trusts
  the body: it only accepts `CHECKOUT_STATUS_CHANGED` with an `id`, re-fetches that
  checkout from SumUp with our key, and takes action, `session_id`
  (`checkout_reference`) and amount from SumUp's answer. A forged body can at most
  trigger a status re-check; a checkout of another merchant should not be retrievable with our key (to confirm in the sandbox).
  Reviewer findings of 2026-11-17, fixed in code (unit-tested, not yet run against the
  SumUp sandbox): (1) the callback URL used to carry the shared `wh_secret` and was echoed
  into `payment_session.data.raw_checkout.return_url`, readable by the cart owner. Now
  the provider wrapper `src/modules/sumup-payment` (registered in `medusa-config.ts`
  instead of the plugin's provider, same id `pp_sumup_sumup`) registers
  `?ref=<session id>&wh_token=<HMAC(secret, session id)>`, pins `redirect_url` and the
  reference too (a shopper could pass their own via the session `data`), and
  `verifySumupWebhookSecret` (`src/lib/sumup-webhook-secret.ts`, wired in
  `src/api/middlewares.ts`) answers 401 without a valid token for that `ref`
  (timing-safe, fails closed when unset). Sessions created before this carry the old
  URL, readable by those shoppers: `SUMUP_WEBHOOK_SECRET` MUST be rotated in the same restart that deploys this code on every environment that created SumUp sessions before it (the dev server), as the old value is now the HMAC key; a secret ever stored in session data is never a live key (`REVIEW_TASKS.md`). (2) The HTTP logger still logs the URL
  and cannot be configured to skip a path (hard-coded in the framework); the token is
  per session (a leaked token only allows re-checking that one session; it does not expire), so this matters little now. (3) `verifySumupWebhookEvent`
  (`src/lib/sumup-webhook-check.ts`) runs before Medusa queues the event: for a paid
  checkout SumUp's session id and amount must equal the payment session's and the
  URL's `ref`, else nothing is queued or captured (error log); a failed lookup answers
  503 so SumUp retries. Same check function as the job. Currency is still not compared.
  (3b, second review) the route is rate limited per `ref` (20/min), malformed checkout ids (`/^[A-Za-z0-9_-]{1,64}$/`) are answered 200 and dropped before any SumUp call (the SDK interpolates the id unencoded), the job logs `reconcilePaidMismatch`, and the wrapper passes only allow-listed `data` keys to the plugin and strips a top-level `return_url` from stored data; the storefront's `redirect_url` (carries cart_id/country_code, needed by the return route) is accepted only for the configured page and origin. (4) The job counts a session only if an order exists afterwards, otherwise logs an
  error (session id only). (5) `scrubError` masks `SUMUP_API_KEY` and
  `SUMUP_WEBHOOK_SECRET`. Other layers: `medusa-config.ts` refuses a production start
  with a secret under 32 characters; the job `src/jobs/sumup-reconcile-sessions.ts`
  (`src/lib/sumup-reconcile.ts`, every 10 min, `SUMUP_RECONCILE_CRON`) re-checks
  pending SumUp sessions 10 min to 24 h old and runs `processPaymentWorkflow`
  (capture plus cart completion) only when SumUp reports the checkout paid for that
  session id and amount, which covers a lost webhook. Tests: unit specs
  `sumup-webhook-secret`, `sumup-webhook-check`, `sumup-payment-provider`,
  `sumup-reconcile`, `scrub`, `sumup-plugin-webhook` (pins the plugin behaviour above), `sumup-webhook-route`. Unverified on a running server: boot registration of the wrapper, 401 on dev (dev still runs the old code), whether SumUp keeps the `ref`/`wh_token` query on callbacks, `query.graph` amount type.
  Open before live credentials: the sandbox end-to-end run (plan in
  `.working-files/sumup-webhook-verification/plan.md`) and the
  `legal-security-reviewer` verdict.
- No secrets are currently at risk: `SUMUP_API_KEY`/`SUMUP_MERCHANT_CODE`
  are empty in `.env.template` (never a real value), `.env` itself is
  gitignored at both `backend/.gitignore` and
  `backend/apps/backend/.gitignore`, `git log --all` over every `.env`
  path in this repo's history shows nothing was ever committed, and no
  application code outside `medusa-config.ts` references the raw
  credential values (checked directly, not assumed).
- **What's still needed once the sandbox account details arrive:**
  1. Drop `SUMUP_API_KEY`/`SUMUP_MERCHANT_CODE` into `.env`.
  2. Fix or compensate for the webhook-verification gap above — before,
     not after, real credentials are dropped in.
  3. Enable the `sumup` provider for the EUR region in Medusa Admin
     (Settings → Regions → Payment Providers) — registering it in code
     doesn't auto-enable it for a region.
  4. Storefront checkout UI: the default Next.js starter's payment step
     doesn't know about SumUp. Needs a `/checkout/sumup/return` page
     (the plugin's `redirectUrl` target) and a hosted-checkout redirect
     step in the payment flow. This depends on the custom storefront
     work below, not just the backend.
  5. Run the plugin's own documented sandbox checklist (hosted checkout,
     widget, webhook-driven update, full + partial refund, the `amount:
     11` deliberate-failure test, expired/canceled checkout handling).

### Task 6 — TriCon/Tridata: shared debug-logging infra prepared
Status: **prepared, not activated** (no WSDL/IdentifyGuid yet)

- Added `src/lib/integration-logger.ts` — a small structured-logging
  wrapper for any external-system call. Every call gets a correlation
  ID and a consistent `[scope]` prefix (e.g. `[tridata]`), logged on
  start, success (with duration), and failure (with duration + error) —
  so once integration code exists, its traffic is filterable out of the
  rest of the backend's logs with `grep '\[tridata\]'`.
- Added `src/lib/tridata/client.ts` — a `TridataClient` stub covering a
  representative slice of TriCon's 44 functions (catalog, images,
  stock, orders, order state, invoices — one per category from
  `tricon-integration-notes.md`'s function table), every method already
  wired through the logger above. Each throws "not implemented" until
  filled in with a real SOAP call — intentional, so a caller fails
  loudly rather than silently no-opping.
- Added `TRIDATA_WSDL_URL`/`TRIDATA_IDENTIFY_GUID` to `.env.template`
  (empty placeholders).
- **What's still needed:** the actual blocker hasn't moved — no WSDL
  URL or `IdentifyGuid` yet (contact TriData support: +49 911 247675-0
  / support@tridata.de, per `tricon-integration-notes.md`). Once that
  exists: fill in `TridataClient`'s method bodies with real SOAP calls,
  and build the actual `tridata-sync` custom module (`TridataProductMap`,
  `TridataOrderMap`, `TridataSyncLog` — see the schema-design table
  above) that calls it on a schedule/workflow. The logging infra here
  is prep for that, not a replacement for it.

### Task 7 — Custom storefront: homepage + shared chrome
Status: **done** (first slice of a multi-page milestone)

- Replaced Medusa's generic starter design with BikeOne's own, matching
  `wireframes/homepage.html`: design tokens (colors, Oswald/Inter/
  JetBrains Mono fonts) ported into `tailwind.config.js` +
  `globals.css`; dark sticky header with mobile drawer, search (submits
  to `/store?q=`, no Algolia configured so no live suggestions), a
  Click & Collect store picker, and a category nav row; footer with
  real store/brand/category data; homepage hero (using the wireframe's
  own reference photo), trust strip, and a real product grid.
- All content is real backend data (`listCategories`/`listCollections`/
  `listProducts`), not the wireframe's hardcoded arrays. Fixed
  `money.ts`'s locale default (`en-US` → `de-DE`) so prices render as
  `4.999,00 €` everywhere, not `€4,999.00`.
- **Known placeholders, not bugs:** the store-picker's two BikeOne
  addresses are static (no public Store API for stock locations exists
  yet — needs the not-yet-built `store-profile` module); legal footer
  links (Impressum/AGB/Datenschutz/Widerrufsrecht) point at `#` rather
  than fabricated content, since that's GDPR/legal-compliance work, a
  separate flagged milestone.
- Verified in-browser with Playwright (mobile + desktop viewports):
  all 4 bikes render with correct data, mobile drawer and both
  store-picker variants open and work correctly. Caught and fixed two
  real bugs this way — an invalid Tailwind color class made the "DE"
  badge invisible (white-on-white), and the mobile store-picker panel
  overflowed off-screen (was positioned relative to its 38px icon
  button instead of the full header).
- Remaining pages, in the order agreed: category/PLP → product detail →
  cart/checkout → account → Click & Collect store-selection flow. Each
  is its own sizeable slice; continuing across follow-up turns.

### Task 8 — Custom storefront: category/collection/search listing pages
Status: **done**

- Matches `wireframes/gravelbikes.html`: breadcrumb, page head with a
  real result count, sort dropdown, a Frame Size filter (real
  product-option data, not the wireframe's mocked brand/price/usage
  facets — those don't map onto our actual data model), active filter
  chips, product grid, prev/next pagination. Mobile gets a slide-in
  filter drawer, desktop a sticky sidebar.
- **Bigger find:** `/store` (all-products page) was 100% Algolia
  InstantSearch under the hood, and this project has no Algolia
  credentials configured anywhere — it rendered nothing. That's also
  where the homepage's search bar links (`/store?q=...`), so search was
  silently broken end-to-end since Task 7. Replaced it with the same
  server-rendered approach the category/collection pages already used
  (no Algolia needed), and wired `q` through to Medusa's native
  product-list text filter — search now genuinely works. Removed the
  fully-dead Algolia component tree it left behind.
- Verified in-browser: category pages (including an empty one),
  collection/brand pages, search with results and with none, the Frame
  Size filter. Caught and fixed a second real bug — the header's result
  count didn't update when a filter was applied.

### Task 9 — Custom storefront: product detail page
Status: **done**

- Matches `wireframes/produkt-trek-checkpoint-sl6-axs.html`. Kept the
  existing variant-selection/`addToCart` logic entirely as-is (it
  already worked correctly — real Medusa cart mutations) and restyled
  around it: brand, title, stock row, a Frame Size grid, a CTA button
  showing the live price, a spec table, description, delivery/returns
  info, related products. Also restyled the mobile sticky action bar,
  which still had unstyled English copy clashing with the rest of the
  German UI once scrolled past the main CTA.
- **Deliberately doesn't match the wireframe on two points:** the spec
  table only shows fields we actually have (brand, frame sizes,
  weight) — the wireframe's frame/fork/groupset/wheel/tire rows are
  fabricated marketing copy for a different product, and real specs
  are TriCon/Tridata catalog data (see Task 6), not something to
  invent here. The gallery is a single "photo folgt" placeholder, not
  a multi-thumbnail set — there are no real product photos, and faking
  swappable thumbnails for nonexistent images would be worse than one
  honest placeholder.
- Verified in-browser: real add-to-cart end-to-end (select a size →
  cart mutation → header badge count updates), all 4 product pages
  render, mobile sticky bar now visually consistent.
- **Update 2026-12-01 (sizes, geometry, gallery fix):** size selection
  (`Größe` option, not preselected; cart button "Größe wählen" focuses the
  sizes and says why; "ausverkauft" / "nicht verfügbar" per value; price
  and surcharges for the partial selection; "Material · ca. Gewicht" under
  the price; fit note "Passt bei etwa … cm Körpergröße"), sections
  Beschreibung / Ausstattung (overview + equipment groups from
  `metadata.details`) / Herstellerinformationen / Geometrie (sizes as
  columns, sticky first column) / Versand with anchor links. Selection,
  matching variants and selected variant live in
  `product-options-context` (also the `?v_id=` sync). Gallery now follows
  the variant <-> image links, so changing the Schaltung changes the photo
  (`lib/util/gallery-images.ts`). Rules: guide 12a "Größenwahl",
  "Geometrietabelle"; data decisions:
  `planning/3-Architecture_Tech_Stack/decisions.md` ("Frame sizes, geometry
  and equipment"). Self-checks: `scripts/check-gallery-images.mjs`,
  `check-variant-selection.mjs`, `check-bike-details.mjs`. Geometry and
  equipment are only example data on `cervelo-s5` in dev; real
  manufacturer files are open (TODO.md).

### Task 10 — Custom storefront: cart & checkout
Status: **done**

- Matches `wireframes/warenkorb-checkout.html`. Cart page (`/[countryCode]/
  cart`): `.cart-item` cards with thumbnail/brand/name/size, a +/− qty
  stepper (replacing the old unstyled `<select>` dropdown), a remove link,
  and real German totals (Zwischensumme/Versand/Rabatt/MwSt./Gesamt). All
  mutations are the same real Medusa cart calls as before
  (`updateLineItem`, `deleteLineItem`, `applyPromotions`) — only the
  markup changed. Deleted the now-dead `cart-item-select` component the
  old dropdown used.
- Checkout (`/[countryCode]/checkout`): kept Medusa's real `?step=`
  accordion (`Addresses` → `Shipping` → `Payment` → `Review`, each backed
  by its real server action — `setAddresses`, `setShippingMethod`,
  `initiatePaymentSession`, `placeOrder`) and laid the wireframe's visual
  language over it rather than forcing it into the wireframe's separate
  step-nav-with-circles markup: a new `StepNav` component reflects real
  cart state (address filled, shipping method set, payment session
  active) as done/current/upcoming circles and lets you click back to any
  completed step; a shared `StepCard` gives every step the wireframe's
  card-with-title-and-edit-link shell; a new `checkout/components/
  form-field` gives the address forms the wireframe's labeled bordered
  inputs. A new minimal dark checkout header (logo, "Sicher einkaufen —
  SSL-verschlüsselt", back-to-cart) replaces the old generic "Medusa
  Store" header — deleted the now-dead `MedusaCTA` component and its
  Medusa/Next.js icon files along with it, since nothing referenced them
  once removed from checkout's layout.
- **Payment step is deliberately honest, not decorative.** Verified via
  `GET /store/payment-providers` that only `pp_system_default` (Medusa's
  built-in manual/test provider) is registered for this region —
  SumUp is prepared but not activated (Task 5), and no Stripe key is
  configured. The payment option-card is labeled "Testzahlung" with a
  plain-language note ("Schließt die Bestellung ohne echte
  Zahlungsabwicklung ab — aktuell ist noch kein produktiver
  Zahlungsanbieter angebunden") and an orange "nur zum Testen" badge,
  instead of the wireframe's fake credit-card entry form — showing that
  form would have implied a real charge that cannot happen here. Clicking
  it and placing the order runs the same real `sdk.store.cart.complete`
  call as before and produces a genuine Medusa order.
- **Click & Collect is shown, not faked.** There is no pickup
  fulfillment set in this store (confirmed via `GET /store/
  shipping-options` — only "Standard Shipping"/"Express Shipping" exist,
  both real `manual_manual` options), matching PLAN.md's existing note
  that the `order-fulfillment-extension` module isn't built. Rather than
  omit it entirely, both the cart sidebar and the checkout delivery step
  show it as a clearly disabled, greyed-out card labelled "Bald
  verfügbar — Abholung in Oldenburg oder Osnabrück ist noch nicht
  buchbar" — visible so it isn't a surprise, but not selectable and not
  wired to any fake behavior. `Shipping`'s real pickup-fulfillment-set
  code path (`_pickupMethods`) is left intact and would render real
  pickup options automatically once that module exists.
- **Checkout account choice deliberately simplified.** The wireframe's
  step 1 has a "Gast bestellen vs. Konto erstellen" radio with an inline
  password field. Real customer auth (login/register) already exists as
  its own flow at `/account`, entirely separate from the checkout form,
  and PLAN.md still lists full auth/account integration as a later,
  not-started milestone. Building a second, inline "create account"
  control here that doesn't actually create an account would be exactly
  the kind of fake functionality this task warned against, so checkout
  instead shows a one-line honest note for guests ("Du bestellst als
  Gast. Bereits Kunde? Jetzt anmelden.") linking to the real `/account`
  login/register page.
- Order confirmation (`/[countryCode]/order/[id]/confirmed`) restyled to
  match the wireframe's `.confirm-hero` (checkmark, "Danke für deine
  Bestellung!", real order number/email), a real items+totals summary, a
  real delivery/payment recap and the same return-policy copy used on
  the product page. Built as new `order/components/confirmation-*`
  components rather than restyling the existing shared `order/
  components/{items,shipping-details,help,order-details}` — those are
  also used by the account module's order-history detail page
  (`/account/orders/details/[id]`), which is out of scope for this task
  and stays untouched, matching the same discipline applied to the
  shared `Input`/`Checkbox`/`NativeSelect`/`Button` primitives used by
  account forms (checkout builds its own local `TextField`/`SelectField`/
  `StepSubmitButton` instead of restyling those shared components).
  `order/components/payment-details` was restyled directly since it's
  only ever used from the confirmation page.
- `npx tsc --noEmit` clean. `next lint` has a handful of pre-existing
  errors/warnings, all in files this task didn't touch (`global-error.tsx`,
  unrelated `lib/data/cart.ts` functions, `language-select`,
  `product-actions`) — confirmed via `git diff --stat` against each.
- Verified in-browser end-to-end with Playwright at both a 420px and a
  1400px viewport: browsed a category → product → added a Cervélo
  Áspero-5 to the cart → on the cart page, used the qty stepper (1→2,
  price recalculated live) and applied a real seeded 10%-off promotion
  code (`BIKEONE10`, created via the Admin API for this test, active in
  the store) → "Weiter zur Kasse" → filled a real shipping address
  (redirect correctly carried the submitted country code) → selected
  "Standard Shipping" (a real fulfillment option, €10) → selected the
  "Testzahlung" payment option → placed the order → landed on a real
  `/order/order_.../confirmed` page with a real Medusa order number,
  correct totals (subtotal, discount, shipping, total) and the address/
  payment recap. Repeated the full flow at mobile width, including
  opening/closing the collapsible "Bestellübersicht anzeigen" summary
  toggle. Confirmed the empty-cart state separately.
- **Bug found and ruled out, not fixed:** full-page Playwright
  screenshots of the checkout pages initially looked like the sticky
  dark header was rendering a second time mid-page. Isolated with a
  viewport-only (non-fullPage) screenshot and confirmed the header
  renders exactly once in the right place — it's a known Playwright
  `fullPage` artifact with `position: sticky` elements (they get
  re-painted at each stitched scroll segment), not a real bug.
- **Known pre-existing/out-of-scope, not touched:** MwSt. shows `0,00 €`
  throughout cart/checkout/confirmation because the `dk` region has no
  tax rates configured in the seed data — real cart/order data, a region
  setup issue rather than anything in the cart/checkout UI. Both
  Standard and Express shipping cost the same seeded €10 flat rate
  (unchanged Medusa demo fulfillment data, not something this task's
  scope covers).

### Task 11 — Custom storefront: account & Click & Collect
Status: **done** — last page of the custom-storefront milestone

- Matches `wireframes/mein-konto.html`. Kept the official Next.js
  starter's real account logic entirely as-is — login/register
  (`sdk.auth.*`), logout, `updateCustomer`, `createAddress`/
  `updateAddress`/`deleteAddress`, `listOrders`/`retrieveOrder`, and the
  order-transfer-request flow are all untouched real Medusa calls — and
  restyled the markup and information architecture around them:
  - A single `AccountNav` (`account-nav`) now renders one responsive tab
    list (horizontal scroll pills on mobile, sticky sidebar on desktop)
    that links to real routes — `/account/orders` (default, "Bestellungen"),
    `/account/profile` ("Meine Daten"), `/account/payment`
    ("Zahlungsmethoden"), `/account/logout` ("Abmelden") — replacing the
    starter's two separately-coded mobile/desktop nav blocks and its
    generic profile-completion "Overview" dashboard (deleted; nothing in
    the wireframe corresponds to it, and `/account` now server-redirects
    straight to `/account/orders`). `/account/addresses` (the old
    starter's own route) now redirects to `/account/profile` rather than
    404ing for anyone with an old link, since the wireframe folds the
    address book into "Meine Daten".
  - **Bestellungen**: a new `order-list` renders the wireframe's
    expandable `.order-card`s from real order data — real status pill
    (mapped from Medusa's actual `fulfillment_status` enum, not
    fabricated), real item rows, real totals. "Rücksendung im Store
    starten" is honestly scoped: it's a client-only reveal of static
    instructions ("bring the item with this order number to a store"),
    never a real return/refund API call (Medusa's return workflows exist
    but nothing in this storefront initiates one) — gated on
    `fulfillment_status === "delivered"` with an approximate 30-day
    window measured from the order date (there's no separate
    "delivered at" timestamp surfaced here, so this is a known
    approximation, not exact). The real order-transfer-request feature
    (`TransferRequestForm`, not in the wireframe but genuinely working)
    was kept and restyled rather than dropped.
  - **Meine Daten**: a new `personal-data-card` combines the starter's
    separate `ProfileName`/`ProfilePhone` editors into the wireframe's
    one card with one real "Speichern" (`updateCustomer`). Email is
    shown but disabled with an explanatory note, and the starter's
    `ProfilePassword`/standalone `ProfileEmail` editors were deleted
    outright rather than restyled — both were already non-functional
    stubs in the starter (`ProfileEmail` had a `// TODO: It seems we
    don't support updating emails now?` and never called an API;
    `ProfilePassword` only logged to the console), so wiring either into
    a real-looking "Speichern" button would have been exactly the fake
    functionality this project's discipline (see Task 5/10) rules out —
    and neither field exists in the wireframe's "Meine Daten" panel
    anyway. `address-book` was rebuilt with the wireframe's inline
    expand/collapse forms (add + per-address edit) in place of the
    starter's modal dialogs, still calling the same real
    `addCustomerAddress`/`updateCustomerAddress`/`deleteCustomerAddress`
    actions. The starter's separate `ProfileBillingAddress` (a second,
    parallel `is_default_billing` address form) was dropped — the
    wireframe has one address book, not a separate billing-address
    concept, and nothing else in the app reads `is_default_billing`.
  - **Zahlungsmethoden**: the wireframe shows a saved test VISA card and
    an "add card" form that collects a card number/expiry/CVC and
    pretends to save it. There is no `saved-payment-instrument` module
    (see "Later milestones") and no active payment provider besides
    Medusa's manual test provider (SumUp prepared, not activated — Task
    5/10) — nothing would actually store or charge a card. Collecting
    real-looking card details for a form that does nothing would be
    fake functionality, so this tab is instead an honest "Bald
    verfügbar" state, matching cart/checkout's existing treatment of
    Click & Collect.
  - **Abmelden**: a new `/account/logout` route (`logout-panel`) shows
    the wireframe's confirm card and calls the real `signout` server
    action on confirm — no fake "you are logged out" screen; after
    sign-out the real redirect to `/account` naturally shows the login
    form again, which *is* the "logged out" state.
  - Deleted now-fully-dead code after confirming no other references:
    the generic `checkout/components/submit-button` (superseded by a new
    local `account-button`, matching how checkout already has its own
    local `StepSubmitButton` for the same reason), `common/components/
    {input,modal,native-select}`, `lib/context/modal-context.tsx`, and
    the `eye`/`eye-off`/`map-pin`/`package`/`user` icon components —
    all were only ever reachable from the account files this task
    rewrote. Also fixed two real bugs found while restyling: `register`
    linked to `/content/privacy-policy` and `/content/terms-of-use`,
    neither of which exists (404) — pointed at `#` instead, matching the
    footer's own established placeholder pattern for not-yet-built legal
    pages; and `account-layout` linked to a `/customer-service` page
    that also doesn't exist — removed (not in the wireframe either).
- **Click & Collect is a real preferred-store picker, not a pickup/
  reservation flow.** Read `wireframes/click-collect-filiale.html` in
  full before building anything: it's not a checkout step, it's a
  demo-wrapped *component* (a store-select widget with a placeholder
  map, two store cards, and a toggle to preview it either standalone or
  embedded in a fake cart sidebar) meant to illustrate a Click & Collect
  UX that assumes a working pickup-fulfillment backend — one this store
  doesn't have (no `order-fulfillment-extension` module, no pickup
  fulfillment set — see Task 10's cart/checkout notes, still true).
  Rather than build something that *looks* like it reserves a pickup
  slot, this task separated what's real from what isn't:
  - **Real and built:** a new `/click-collect` page
    (`click-collect/components/store-select`) lets a customer pick
    Oldenburg or Osnabrück and save it as their preferred store — using
    the exact same `bikeone_preferred_store` localStorage key as the
    existing header `store-picker` (extended, not duplicated: both now
    read store data from a new shared `lib/data/stores.ts` instead of
    the store-picker's previous private copy, and the store-picker
    panel gained an "Alle Filialen & Öffnungszeiten →" link into the new
    page). Verified in-browser: selecting Osnabrück and saving updates
    `localStorage`, and the header strip on the homepage immediately
    reflects it on the next page load — a real, working, shared
    preference, not a second parallel mechanism.
  - **Deliberately left out, not fake-implemented:** the wireframe's
    per-store, per-product stock line ("3× auf Lager in dieser Filiale"
    / "Auf Bestellung — 2-3 Werktage") — there's no store-level stock
    API; the "reserve it, we'll hold it for you" copy — no pickup
    fulfillment exists to honor that; the "Termin für Bike-Fitting
    vereinbaren" appointment request ("✓ wir melden uns zur
    Bestätigung") — no appointment/CRM backend and no real contact
    channel to fabricate one from; and the wireframe's own
    developer-facing "Auswahl-Status" debug panel and embedded-in-cart
    demo toggle — both are wireframe-authoring aids, not something a
    real page should ship. The page instead carries a plain-language
    "Bald verfügbar" note that Click & Collect *ordering* isn't bookable
    yet, same tone as cart/checkout's existing disabled Click & Collect
    card.
  - **Update 2026-11-14: renamed to `/standorte` ("Standorte") + real
    map.** The page is store info + preferred-store choice, not a Click
    & Collect flow, so the route moved to `(main)/standorte` and the
    module to `modules/store-locator`; `/:countryCode/click-collect`
    308-redirects there (`next.config.js`), the header store-picker
    link and `sitemap.ts` point at it. The placeholder map is replaced
    by `store-locator/components/store-map`: plain `leaflet` (not
    `react-leaflet`, Hippocratic license) with OpenStreetMap tiles
    behind a 2-click notice, so no request reaches OSM before
    "Karte laden" (decision in
    `planning/3-Architecture_Tech_Stack/decisions.md`). Store
    coordinates (`lat`/`lng` in `lib/data/stores.ts`) were geocoded once
    via Nominatim. Go-live follow-ups (privacy policy text, tile
    provider) are in `TODO.md`.
- `npx tsc --noEmit` clean. `next lint` shows the same pre-existing
  errors/warnings as Task 10 noted, all in files this task didn't touch
  (`global-error.tsx`, `lib/data/cart.ts`, `shipping-address`,
  `language-select`, `product-actions`) — confirmed via `git diff
  --stat` against each; zero lint issues in any file this task added or
  changed.
- Verified in-browser with Playwright at both 420px and 1400px: full
  account lifecycle — registered a real test customer (no email
  verification required by this store's config), saw the real "Hallo,
  {first_name}" greeting and empty "Noch keine Bestellungen vorhanden."
  state, edited the personal-data card (phone number, saved and
  persisted), added a real address, edited it in place, deleted it
  (native confirm dialog, real `deleteCustomerAddress` call verified by
  the card disappearing), viewed the honest Zahlungsmethoden "Bald
  verfügbar" panel, logged out via the confirm flow, and logged back in
  — all against the real backend, no mocked data. Separately ran a full
  add-to-cart → checkout → place-order flow as this same test customer
  and confirmed the resulting real order (`#5`, `In Bearbeitung`,
  correct total) appears in "Bestellungen", expands to show the real
  line item, and correctly shows "Rücksendung erst nach Zustellung
  möglich." (not yet delivered). Tested Click & Collect: selected
  Osnabrück, saved it, confirmed `localStorage` held the real value and
  the header on a fresh page load showed it. No console/page errors in
  any of these flows.
- **Found, not fixed (out of scope):** the homepage hero trust strip
  (`wireframes/homepage.html` copy, Task 7, untouched by this task)
  reads "Click & Collect: online reservieren, innerhalb von 2 Stunden
  abholbereit im Wunschstore" — a claim that a real reservation/pickup
  flow exists, which is inconsistent with the honest "Bald verfügbar"
  treatment this task and Task 10 both gave Click & Collect everywhere
  else. Left untouched since editing the homepage is explicitly out of
  this task's scope; flagged here as a follow-up.

### Task 12 — Shop setup review: national availability, real inventory, color variants
Status: **done**

Rewrote `backend/apps/backend/src/migration-scripts/initial-data-seed.ts`
end to end. Verified with a fresh `make reset-db` (Docker/Postgres/Redis
brought up manually — `dockerd` wasn't running), `npx tsc --noEmit` clean
in both `apps/backend` and `apps/storefront`, `npx eslint` clean on the
rewritten file, and a real Playwright run against the running dev servers
(`/opt/pw-browsers/chromium`) covering the Store API, product pages, and
two full cart→checkout→order flows (see each part below and the closing
"Verification" note).

**1. National availability (region/shipping/tax) — deliberately DE-only,
not DE/AT/CH**
Replaced the old demo-seed region (`"Europe"`, 7 countries) with a single
`"Deutschland"` region: `eur` only, country `de` only, one `tp_system` tax
region for `de` (the other 6 countries' tax regions dropped entirely, not
left half-configured). Store `supported_currencies` is `eur` only (`usd`
removed, and dropped from every variant/shipping price too — a currency
the store doesn't support is dead data, not a hedge). Shipping-option copy
is the exact German text specced: "Standard-Versand" (`type.label`
"Standard", `type.description` "Versand in 2–3 Werktagen.") and
"Express-Versand" ("Express" / "Lieferung innerhalb von 24 Std."), same
€10 flat amount as before on both (no new pricing invented).
**This is a deliberate, documented narrowing of `schema-design.md`'s
DE/AT/CH region**, not an oversight — the user's own fresh feedback this
session asked to "start with national availability first to keep things
easy," which is narrower than the design doc and takes precedence per
that instruction. Widening back to AT/CH later is a small, additive change
(add `at`/`ch` to the region's `countries` array + two more
`createTaxRegionsWorkflow` entries), not a redesign.

**2. Two real stock locations, real fulfillment across both**
Replaced the single Copenhagen "European Warehouse" with two real
`stock_location` rows, addressed and phoned exactly as the storefront
footer already shows them (nothing invented): **BikeOne Oldenburg**
(Rheinstr. 16, 26135 Oldenburg, DE, 0441 984 894 83) and **BikeOne
Osnabrück** (Lengericher Landstraße 30, 49078 Osnabrück, DE, 0541 440 952
84). Both are linked to the default sales channel via
`linkSalesChannelsToStockLocationWorkflow`, called once per location, per
`schema-design.md`'s "2 fixed physical locations" decision (not a
simplification to revisit later).
`stock_location` has no native `email` field — that's exactly the gap
`schema-design.md`'s not-yet-built `store-profile` module (`opening_hours`
+ `email`, linked to `stock_location`) is designed to fill. Building that
real custom Medusa module (service, model, migration) was out of scope for
this seed-data task, so each location's email
(`OL@bike-one.de`/`OS@bike-one.de`) is stashed in the stock location's own
`metadata` field for now, exactly as the task scoped it — `store-profile`
itself is still a real, not-yet-started follow-up.
**Fulfillment/shipping shape, researched against Medusa's own source**
(`node_modules/@medusajs/*`, `docs.medusajs.com` was blocked — see §4):
read `@medusajs/link-modules`'s `fulfillment-set-location.js` and
`@medusajs/core-flows`'s `create-location-fulfillment-set.js`, which
confirm a `FulfillmentSet` links to exactly one `stock_location`
(`createLocationFulfillmentSetWorkflow`, the real admin-dashboard
"add fulfillment set to a location" flow, adds one `FulfillmentSet` per
location it's called on). The seed creates **one** shared `FulfillmentSet`
("BikeOne Versand") with **one** service zone ("Deutschland", country
`de`) and the two shipping options, structurally anchored to Oldenburg
(Medusa requires *some* single location). This is safe, not a shortcut
that silently drops Osnabrück's stock, because reading
`@medusajs/core-flows`'s `cart/utils/prepare-confirm-inventory-input.js`
(used by `completeCartWorkflow`) shows inventory reservation at checkout
is aggregated across **every** stock location linked to the cart's sales
channel — not tied to whichever location a shipping option nominally
points at. Confirmed this behaviorally, not just by reading source:
seeded `TREK-DOMANE-SL6-M-BLK` with `0` at Oldenburg and `1` at Osnabrück,
added it to a cart, completed a real order through "Standard-Versand" (the
Oldenburg-anchored option), and checked the inventory levels afterward —
`reserved_quantity` incremented at **Osnabrück**, the location that
actually had the stock, proving the order genuinely fulfilled from the
non-anchor location. Both locations also get a `fulfillment_provider_id:
"manual_manual"` link (not just the fulfillment-set-anchor location),
since either could end up holding the reservation and needs a registered
provider to carry a real `Fulfillment`.
A per-location `FulfillmentSet` (4 shipping options: 2 types × 2 stores)
was deliberately **not** built — it's the architecturally "purer" option
but would show the customer two identically-named, functionally
interchangeable "Standard-Versand" rows (the storefront's checkout
component doesn't even use `insufficient_inventory` to disable a
`shipping`-type option, only a `pickup`-type one — read
`checkout/components/shipping/index.tsx` to confirm), which is confusing
UX for zero behavioral benefit here. That real per-store structure is
what Click & Collect (a separate, later, explicitly blocked task — see
"Later milestones" below) will actually need, once it exists this
shipping-only task's shape doesn't have to be re-architected, just
extended with real `type: "pickup"` fulfillment sets.
Verified via the Store API: `GET /store/shipping-options?cart_id=...`
returns exactly 2 options (no duplication), each with the correct German
`type.label`/`type.description` and `€10` price.

**3. Realistic per-location inventory**
Replaced `stocked_quantity: 1_000_000` with a real `InventoryLevel` row
per (variant × location) via `createInventoryLevelsWorkflow`, called once
with entries for both locations. Quantities are **placeholder realism, not
real business numbers** — there is no TriCon/Tridata feed yet (still
blocked on WSDL/credentials, Task 6) — generated deterministically from
two interleaved repeating patterns (`OL_PATTERN`/`OS_PATTERN`, length 11)
indexed by each inventory item's sorted SKU, so the seed is reproducible
rather than using `Math.random()`: mostly small 1–5-unit quantities, a
handful of variants that are `0` at exactly one location (exercises
combined-across-locations availability, and the cross-location checkout
case verified in §2), and one variant per 11 that's `0` at **both**
locations (a genuinely sold-out combination). Confirmed via the Store API
after seeding: e.g. Factor Ostro VAM "L / Schwarz" and "XL / Weiß", Trek
Domane SL 6 "XL / Schwarz", and Specialized Stumpjumper "XL / Grün" all
came out fully sold out (`inventory_quantity: 0`) this run — the exact
list will differ if the seed data (product/variant count or order) changes
later, since it's a function of sort position, not hardcoded per-SKU.
`allow_backorder` was left at Medusa's default (`false`) — not
independently revisited this task, since the deterministic zero-stock
cases above already needed the sold-out path to be real, and "should
accessories allow backorder" has no accessories seeded yet to apply it to.
Audited the storefront's stock-aware UI as instructed
(`product-actions/index.tsx`, `option-select.tsx`, `mobile-actions.tsx`):
it already degrades correctly and needed **no fix**. `inventory_quantity`
is fetched on both the PLP-adjacent and PDP product queries
(`+variants.inventory_quantity` in `lib/data/products.ts`), and
`ProductActions`' `inStock` memo already correctly checks
`manage_inventory`/`allow_backorder`/`inventory_quantity > 0` per
fully-selected variant. Confirmed live via Playwright, desktop and mobile
viewports: a 0-stock combination (Factor Ostro VAM "L / Schwarz") renders
the desktop CTA disabled with the text "Ausverkauft" and the mobile sticky
bar's cart button disabled the same way, while switching to an in-stock
combination ("S / Schwarz", qty 9) immediately re-enables both with the
real price/"In den Warenkorb" label. This had simply never been exercised
against real stock numbers before (everything was `1_000_000`), not
actually broken.

**4. Color variants ("Farbe") — researched, not invented**
Added a second product option, **"Farbe"** (German — "Frame Size" stays
English on purpose, a pre-existing inconsistency this task didn't touch),
to all 4 seeded bikes, created inline per product
(`options: [{ id: sizeOption.id }, { title: "Farbe", values: [...] }]`)
rather than through the shared/reused `createProductOptionsWorkflow` path
`sizeOption` uses — that shared path enforces a **globally unique option
title**, confirmed the hard way (`Product option with title: Farbe,
already exists` on the first seed attempt) once a second product tried to
reuse it with different values.
**Manufacturer verification: blocked, not skipped.** Attempted `WebFetch`
against `trekbikes.com`, `cervelo.com`, `factorbikes.com`,
`specialized.com` (and `docs.medusajs.com`, for the fulfillment research
in §2) — every one came back `EGRESS_BLOCKED` from this session's network
egress policy (`curl "$HTTPS_PROXY/__agentproxy/status"` confirms this is
an organization-level policy denial, not a transient failure — per
`/root/.ccr/README.md`, the correct response is to report the block, not
route around it). A follow-up `WebSearch` (not a fetch of the
manufacturer's own page) surfaced plausible-looking current colorway names
for some models via third-party retailers, but results were inconsistent
across retailers/model-years and none of it could be verified against the
primary source. Per this project's standing no-fabrication rule, **every
color for all 4 products is therefore a plain, generic, honest fallback
name** — not manufacturer-verified for any of the four, and not presented
as if it were:
| Product | Farbe values (all generic fallback, none manufacturer-verified) |
| --- | --- |
| Trek Domane SL 6 | Schwarz, Blau, Weiß |
| Cervélo Áspero-5 | Schwarz, Grau |
| Factor Ostro VAM | Schwarz, Weiß, Blau |
| Specialized Stumpjumper | Schwarz, Grau, Grün |

Every size (S/M/L/XL) ships in every color, for all 4 products — a full
cross-product, not a mechanically-trimmed one, but for an honest reason:
with no real per-model size/color availability data to go on (the whole
point of the block above), inventing *exclusions* would itself be a
fabricated availability claim, so the full cross-product is the more
honest choice here, not a shortcut. That's 12 variants each for Trek/
Factor/Specialized and 8 for Cervélo (44 variants total, 88
`InventoryLevel` rows).
SKUs follow the existing `<PREFIX>-<SIZE>` convention, extended with a
3-letter color suffix (`BLK`/`BLU`/`WHT`/`GRY`/`GRN`), e.g.
`TREK-DOMANE-SL6-M-BLK`. Variant `title` is `"<size> / <color>"`, e.g.
`"M / Schwarz"`.
**Found, not fixed (flagged for whoever builds the swatch UI next):** the
order Medusa returns `product.options` in is **not consistent** between
products — Factor Ostro VAM renders "Frame Size" before "Farbe", but Trek
Domane SL 6 renders "Farbe" before "Frame Size" (confirmed live via
Playwright, `span.font-heading` text order on each PDP). Nothing in this
task's scope required a fixed order, but a size-then-color swatch layout
should not rely on `product.options` array order — sort/find by
`option.title` in the render layer instead of mapping the array
positionally.

**Frontend follow-up done (same task, storefront side):** built a real
color-swatch selector for "Farbe" and wired it to the gallery placeholder,
on top of the option/value data above.
`product-actions/color-swatch-select.tsx` is a new sibling to the existing
`option-select.tsx` (the Frame Size button grid) — small circular swatches
instead of text buttons, selected state via an accent ring, each color
name mapped to a real CSS color through a small local lookup
(`Schwarz`→`#111111`, `Blau`→`#2554c7`, `Weiß`→`#ffffff` with a visible
border since it'd otherwise vanish on the light card background,
`Grau`→`#8a8a8a`, `Grün`→`#2f7a3f`) — kept to exactly the 5 generic
fallback color names the seed actually uses, nothing invented. Which
selector renders for a given `option` is decided by `option.title ===
"Farbe"` (`product-actions/option-title.ts`), never by array position —
directly addressing the array-order inconsistency flagged above; confirmed
live that both option groups still render correctly and in their
product-specific order on both Trek (Farbe first) and Factor (Frame Size
first).
`ColorSwatchSelect` reuses the exact same `updateOption`/`setOptionValue`
plumbing `OptionSelect` already used — no parallel selection state was
built. That plumbing itself moved: the `options` state and its setter used
to live only inside `ProductActions`'s own `useState`; they're now owned by
a new `ProductOptionsProvider` (React Context,
`product-options-context/index.tsx`) so `BikeOneGallery` — a sibling of
`ProductActions` in `templates/index.tsx`, not a descendant — can read the
same selection. `ProductTemplate` (still a Server Component) wraps the grid
containing both `<BikeOneGallery>` and the `Suspense`-wrapped,
async-fetched `<ProductActionsWrapper>` in `<ProductOptionsProvider
product={product}>`; both children are passed through as ordinary JSX
composition (the standard Server-Component-renders-Client-Component /
Server-subtree-passed-as-children pattern), and the Context still reaches
`ProductActions` even though it's instantiated two Server Component layers
down inside `ProductActionsWrapper`'s async fetch, because Context
propagates through the rendered element tree regardless of the
Server/Client boundaries within it. `BikeOneGallery` itself became a
Client Component (`"use client"`) so it can call
`useProductOptionsContext()`.
Per-color product photos remain explicitly out of scope — there is still
no real photo to switch to, and inventing one was never on the table — but
the gallery is no longer a total no-op with respect to color: `Produktfoto
folgt` becomes `Produktfoto folgt — Farbe: Schwarz` (etc.) once a color is
selected, confirmed live to update immediately on swatch click, from both
the desktop selector and the mobile sticky-bar's expanded sheet.
`mobile-actions.tsx`'s expanded modal got the identical
`ColorSwatchSelect`/`OptionSelect` branch-by-title treatment as the desktop
`ProductActions` render, so Farbe and Frame Size both appear there too, in
whatever order that product's `product.options` gives them.
Verified live via Playwright (`/opt/pw-browsers/chromium`), desktop
(1280×900) and mobile (390×844) viewports, on Trek Domane SL 6 (Farbe
before Frame Size) and Factor Ostro VAM (Frame Size before Farbe): color
swatch counts match each product's Farbe value count (3 for both), both
option groups render in the product's own order on desktop and inside the
mobile sheet, selecting a color updates the gallery caption text exactly as
above, selecting the known 0-stock combination (Factor "L / Schwarz")
still correctly disables the CTA with "Ausverkauft" once color is part of
the selection, and a real add-to-cart on an in-stock combination (Factor
"S / Schwarz", €8.999,00) succeeded — the cart line item correctly reads
"Factor Ostro VAM — Größe S / Schwarz" at the right price. No console
errors during any of the above. `npx tsc --noEmit` and `npx eslint`
(via `next lint`) are clean on every changed/added file (the handful of
lint errors `next lint` reports elsewhere in the storefront predate this
change and are untouched).

**Cross-cutting fixes needed to make the above actually run:**
`scripts/setup.sh` hardcoded `NEXT_PUBLIC_DEFAULT_REGION=dk` (a leftover
from the old demo-seed region, which happened to include Denmark) — with
the region now `de`-only, the storefront's country-code middleware
couldn't resolve a default region without this. Fixed to `de`, plus the
matching stale `/dk` mentions in `README.md` and `backend/README.md`.

**Verification performed (per this task's own checklist):**
Docker (`dockerd` started manually, `docker info` confirmed healthy) +
`make up` + `make reset-db` (required — region/stock-location/inventory
shape changed) ran clean end to end. `npx tsc --noEmit` clean in both
`apps/backend` and `apps/storefront`; `npx eslint` clean on the rewritten
seed file. Verified via the Store/Admin API and Playwright against the
real running dev servers: `GET /store/regions` returns exactly one
Germany/EUR region; `GET /admin/stock-locations` shows both real
addresses; a product page shows both "Frame Size" and "Farbe" selectors
with real per-combination price/stock; a 0-stock combination is genuinely
blocked from add-to-cart (desktop and mobile); two full real orders were
placed end-to-end (cart → address → "Standard-Versand" → "Testzahlung" →
place order → real confirmation page with a real order number) — one an
ordinary in-stock purchase, one specifically exercising the
Oldenburg-anchored shipping option against Osnabrück-only stock to prove
§2's cross-location claim. Dev-server processes (including the detached
`@medusajs/cli/cli.js start --types` and `next-server` children, not just
the top-level `medusa develop`/`next dev`) were killed after verification.

### Task 13 — Bike configurator: swap groupset/wheelset/tires (component upgrades)
Status: **backend and frontend done** (2026-09-29) — see the "Backend
built"/"Frontend built" subsections below for what was implemented and
verified; only the wheelset-image-compositing prototype (explicitly out
of scope, see below) and the two items under "Later milestones" this task
surfaced remain open.
This is not a new idea: `planning/2-Product_Requirements/questions.de.md`
line 88-89 already asked "Bike-Konfigurator (Rahmen-/Komponenten-
Customization) — v1 oder spätere Phase?" and answered "**Spätere Phase,
zeitnah nach v1**" (later phase, soon after v1) — v1 (the custom storefront
rebuild, Tasks 7-12) is now done, so this is that phase. It's also the
concrete expression of **positioning Option 3** from
`planning/1-Market_Competitor_Research/market_analysis-deep.md`
("Boutique für Performance-Upgrades & Customization" — modeled on
edelrad.de's real "Custom Builds" business, where individualized
frameset+component builds escape direct price-comparison and protect
margin, deliberately not the Canyon/Rose D2C-volume model or the
Bike-Discount/Fahrrad-XXL budget model). The wireframe's own PDP spec
table (`wireframes/produkt-trek-checkpoint-sl6-axs.html`) already lists
exactly the parts requested — Schaltung, Bremsen, Laufräder, Reifen — as
static facts today; this feature turns the configurable ones into real
choices.
**Not covered by `planning/5-Database_Schema/schema-design.md`** — that
doc explicitly lists "Bike-fitting appointment booking" etc. under "Out of
scope for v1" but never designed a configurator at all (it wasn't in
scope yet when written). This section extends that doc's own conventions
(native/extended/custom entity tagging, module-links not raw FKs,
Tridata-vs-shop-owned field tagging) rather than inventing a new
methodology — but it's new design, not a correction of something already
decided, unlike Task 12.

**Scope clarification: color is not part of this task.** "Farbe" (Task 12)
is already a real, working Medusa product option — it generates real
variants with their own price/stock, exactly like Frame Size. It stays
that way. This task is specifically about the *other* parts the user
named — Schaltung (shifting/groupset), Laufradsatz/Laufräder (wheelset),
Reifen/Schläuche/tubeless (tires/tubes) — because they need a genuinely
different mechanism, explained next.

**Why this can't just be more `product_option`s (the variant-explosion
trap).** Frame Size × Farbe already gave the 4 seeded bikes 8-12 variants
each (Task 12 §4). Adding Schaltung (e.g. 3 choices) × Laufradsatz (e.g. 3
choices) × Reifen (e.g. 2 choices) as more `product_option`s would
multiply that by 3×3×2=18 per existing combination — Trek alone would hit
~200 variants, each needing its own price and stock row, for combinations
that mostly won't be real inventory (a custom build is assembled to order
from component stock, not pre-built and shelved in every combination).
This also doesn't match how the actual business/competitor model works
(see edelrad.de note above): a customer picks a base bike, then upgrades
individual components with individual price deltas — not "a different
finished bike SKU per combination."

**Proposed architecture — base bike + real component upgrades, not a new
bundling engine:**

0. **Key refinement, from the concrete MVP example below: not everything
   named is the same kind of "part."** A manufacturer-defined variation —
   the bike ships from the factory in either configuration, it's a real
   finished-bike SKU either way (e.g. this MVP's Schaltung and Farbe
   choices, see below) — is not architecturally different from Frame
   Size/Farbe today: it's an ordinary Medusa `product_option`, a bounded
   real variant matrix, no explosion risk. The new `bike-configuration`
   module below is for the *other* kind: a **dealer-added swap** to a
   part that isn't itself a manufacturer-offered finished-bike SKU (this
   MVP's wheelset swap). Telling these apart per part, per bike, is a
   real judgment call each time this feature extends to a new bike — not
   automatic from the part's name alone.
1. **Base bike stays exactly as Task 12 built it** — a real `Product`/
   `ProductVariant`, real price/stock/SKU, now carrying whichever option
   axes are genuinely manufacturer-defined for that bike (Frame Size +
   Farbe today; this MVP adds Schaltung as a third manufacturer-defined
   axis on the Wilier Adlar specifically — see below).
2. **New custom module `bike-configuration`**, module-linked (not raw
   FKs, per `schema-design.md`'s own pattern), used only for genuine
   dealer-added component swaps:
   - `ConfigurableSlot` (linked to `product`) — declares which component
     *categories* a specific base bike can be configured on (e.g. Wilier
     Adlar → slot "Laufradsatz" only, in this MVP — see below). Not every
     bike gets every slot, and most bikes may get none at first — this is
     deliberately opt-in per product, not a blanket feature.
   - `ComponentOption` (linked to a `ConfigurableSlot` **and** to a real
     `product`/`product_variant`) — each selectable upgrade points at an
     already-real, already-sellable product (e.g. the Zipp 303 XPLR
     wheelset, this MVP, is itself a normal catalog product with its own
     real price, and — once Task 6's TriCon sync exists — its own real
     stock). The `ComponentOption` row itself carries **no stored price
     delta** — the price difference is *computed* at cart/checkout time as
     `(selected component's real price) − (that slot's default
     component's real price)`, never a separately maintained number. This
     is what makes a downgrade "just work": if the selected component is
     cheaper than the slot's default, the computed difference is
     negative and the total goes down — exactly the behavior decided
     below — with no special-cased "credit" logic and no risk of a stored
     delta drifting out of sync with either component's real price after
     a TriCon price update. One `ComponentOption` per slot is
     `is_default: true` (Miche, this MVP) — the included choice, €0
     difference against itself by definition.
   - Routing every component through a real product (rather than a
     lighter "attribute + price delta" row with no product behind it)
     means Task 6's existing TriCon sync machinery
     (`tridata-stock-snapshot`, `TridataProductMap`) applies to components
     for free later — no second, parallel sync surface to build. The user
     confirmed these specific components should already exist as known
     articles in Tridata (see MVP decisions below), so this isn't even a
     hypothetical future benefit for this MVP — it's the intended real
     path once WSDL/credentials land (Task 6).
   - **`assembly_fee`**: a field on the build itself (store-level config
     to start, not per-component), defaulting to **€0** per the decision
     below — present in the model from day one so a real fee can be
     turned on later without a schema change, not bolted on after the
     fact.
3. **Cart representation: ordinary line items with a shared build id, not
   a new composite-line-item/bundling engine.** Medusa has no native
   "line item with sub-line-items" concept, and building one is a large,
   risky lift for this task. Instead: a configured bike becomes N ordinary
   real cart line items — the base variant, plus one line item per
   selected *non-default* `ComponentOption`'s variant — all carrying a
   shared `metadata.build_id` (client-generated UUID) and
   `metadata.build_slot`. This is a well-established low-risk pattern (the
   same way "kit"/"bundle" products are commonly done without a dedicated
   bundle engine elsewhere) — cart/checkout/order-history UI groups
   line items sharing a `build_id` under one visual card ("Dein
   Custom-Build: Trek Domane SL 6"); the price total is just the ordinary
   line-item sum, no new pricing engine needed.
4. **Real tie-in to a feature that's already planned, not invented here:**
   `questions.de.md` line 74-75 separately answered that in-store
   "Ready to Ride" pre-assembly before shipping/pickup "**sollte das erste
   nachgelagerte Feature sein**" (should be the *first* post-launch
   feature) — i.e. the business already prioritized build-to-order
   pre-assembly as the top post-v1 feature, independent of this request.
   An order containing `build_id`-tagged line items is exactly the signal
   that workflow needs. This task does not build the staff-facing
   assembly/pick-list workflow itself (a separate future task) — it just
   makes sure the configurator's own data shape (the shared `build_id`)
   is what that workflow keys off, instead of needing its own separate
   marker invented later.
5. **Compatibility rules — deliberately manual for v1, not an automated
   engine.** The user's own framing confirms this is the right call, not
   just a shortcut: "Ein kompletter custom build hat viele
   Abhängigkeiten, z.B. muss das Tretlager passend zum Rahmen sein, eine
   Schaltgruppe kompatibel oder der Lenker kompatibel sein" (bottom
   bracket ↔ frame, groupset compatibility, handlebar compatibility —
   real, hard constraints, not hypothetical). For v1: staff hand-picks a
   small, fixed set of `ComponentOption`s per slot per bike (e.g. this
   MVP's Zipp 303 XPLR as the one wheelset upgrade offered on the Adlar,
   decided by someone who knows it actually fits this frame) — not a
   generic parts catalog cross-checked automatically against frame specs.
   **Compatibility itself is asserted by the person curating each
   `ComponentOption`, never verified or claimed by this plan** — this
   document has no way to confirm a Zipp 303 XPLR is mechanically
   compatible with a Wilier Adlar (axle standard, brake mount, tire
   clearance), that's real domain knowledge belonging to BikeOne/its
   mechanics, and needs real sign-off before this goes live, same as any
   other real-world product fact this project won't fabricate. An
   automated rules engine is explicitly a later stretch goal, not v1
   scope, and shouldn't be started until manual curation actually fails
   to scale.

**MVP decided (2026-09-29), replacing the earlier open questions — real
answers from the user, not guessed:**

**Bike: Wilier Adlar.** A new addition to the catalog (not one of Task
12's 4 seeded bikes) — a real gravel bike from Wilier Triestina, per the
user directly (this project's standing product-fact source when a
manufacturer site can't be reached from this sandbox — see Task 12 §4's
`EGRESS_BLOCKED` finding, still true here).

**Configuration, and which mechanism each part uses:**
- **Schaltung (manufacturer-offered → ordinary `product_option`, like
  Farbe):** Shimano GRX (base/default) ↔ SRAM Rival (upgrade). The user
  confirmed Wilier itself sells the Adlar in either groupset — a real,
  bounded, finished-bike SKU choice, not a dealer add-on. Becomes a third
  `product_option` axis on this product alongside Frame Size and Farbe
  (§0 above).
- **Farbe (manufacturer-offered → ordinary `product_option`):** "Bottle
  Green" and **"Stone Dark"** (corrected 2026-09-29 — the user's first
  message called this "Black/Gray" descriptively; the real Wilier
  colorway name, confirmed once actual product photos landed, is "Stone
  Dark") — real Wilier-offered colorways for this specific model,
  confirmed directly by the user. This resolves Task 12 §4's
  generic-fallback caveat *for this bike only* — the other 4 products'
  colors are still unverified generic fallbacks, that finding stands for
  them.
- **Laufradsatz (dealer-added swap → the new `bike-configuration`
  module):** standard Miche wheelset (default) ↔ Zipp 303 XPLR (upgrade).
  The user was explicit this one is *not* a Wilier-offered configuration
  — "Bis auf die Felgen sind dies auch Konfigurationen, die in diesem
  Fall vom Hersteller angeboten werden" (except the wheels, these are
  configurations the manufacturer itself offers) — confirming §0's
  distinction is the right one: this is the MVP's only genuine
  `ConfigurableSlot`/`ComponentOption` case, everything else on this bike
  is a manufacturer variant axis.
- **Reifen/tubeless:** not part of this MVP's decided scope (the user's
  answer covered Schaltung, Laufradsatz, and Farbe only) — stays a
  possible Phase B slot, not designed further here.

**Tridata:** user confirmed these components ("die Teile") should already
be known articles in Tridata — no new dealer-side Tridata setup expected,
they should map via `TridataProductMap` like any other catalog item once
Task 6's sync exists. Until then, same placeholder-SKU discipline as
Task 12 (a real SKU string, no real stock/price synced yet).

**Assembly fee:** none for now — **€0**, but modeled as a real field
(§2 above) from the start specifically so BikeOne can turn on a real fee
for custom builds later without a schema change.

**Downgrades:** confirmed to reduce the total price. Handled by the
computed-difference pricing in §2 above (no stored delta, no special-cased
credit logic) — a cheaper wheelset than the Miche default simply produces
a negative difference.

**Compatibility:** real and acknowledged (§5 above) — bottom
bracket/frame, groupset, and handlebar compatibility were the user's own
examples of what a full custom build has to get right. This MVP's
specific pairings (GRX↔Rival, Miche↔Zipp 303 XPLR, on this frame) are
given by the user as the domain expert running the shop, not independently
verified by this plan — real mechanic/staff sign-off before this goes live
is still assumed, same as any other real-world product fact this project
won't fabricate on its own.

**Visual preview — decided (2026-09-29):** the preview updates with the
selected configuration by **compositing real, precisely-aligned component
images onto the matching base-color bike photo** — not two photos shown
side by side (the plan's original framing of option 1), and not a
separate rendered/shot image per full combination (option 2). The user
confirmed this directly and said they have a prototype for this
compositing approach, to be brought in later — the exact compositing
mechanism (alignment/anchor points, how a swapped component's image is
positioned over the base photo) is **not designed here**, it follows the
user's prototype once shared.

**Real assets received (2026-09-29), pushed directly to this branch in
`example-product-images/`:**
- `YZ0TZD_Adlar_C9_Bottle_Green_lat_white-1920x1920_9STYYJ-1.jpg` — full
  bike, lateral/side profile, white background, Bottle Green, shown with
  the default config (GRX groupset, Miche wheelset visible).
- `H6UYXD_Adlar_C10_Stone_Dark_lat_white-1920x1920_L5B1UA-1.jpg` — same
  shot, Stone Dark colorway.
- `wh-303-xp-s-dbcl-700f-12x100-std-a1-c-side-s.png` — Zipp 303 XPLR S
  **front** wheel, isolated product shot, transparent background, real
  12×100 front-axle SKU naming.
- `wh-303-xp-s-dbcl-700r-xdr-12x142-std-a1-c-side-s.png` — same wheel,
  **rear**, transparent background, real XDR 12×142 rear-axle SKU naming.
  **Front and rear are separate assets** — compositing needs to place and
  scale each independently at its own wheel position on the base photo,
  not treat "the wheelset" as one combined graphic.
- Base price confirmed: **€3.500** (this project's standing
  no-invented-numbers rule applied — this is the real figure the user
  gave, not a placeholder).

**Gap surfaced by the real assets — confirmed temporary, not a design
limit (2026-09-29):** both base photos show the **GRX** groupset (the
default); no Rival-equipped photo exists yet. The user confirmed Rival
photos are coming later, and stated the actual long-term goal plainly:
**every component should eventually be dynamically visualized on the
bike**, not just the wheelset. This changes how §2's visual layer should
be built: the compositing mechanism must **not** be hard-wired to the
Laufradsatz `ComponentOption` specifically. Whatever asset a given
option value has — a full base-photo replacement (how Farbe already
works) or an overlay (how Laufradsatz will work) — should be attached
generically to *any* selectable value (a plain `product_option` value
like a future Schaltung photo, or a `ComponentOption`), so adding the
Rival photo later is "attach the new asset," never "extend the
mechanism." This doesn't reopen §0's Schaltung-is-a-`product_option`
decision (still correct — it's a real manufacturer SKU choice) — it just
means the image layer is designed decoupled from, and orthogonal to,
that manufacturer-vs-dealer-component distinction. Until the Rival photo
exists, selecting it updates price/cart correctly but the preview keeps
showing GRX — a real, temporary asset gap, not a decided limitation.

The default component (Miche) needs no overlay — it's already in both
base photos, matching how `is_default` already works in §2's pricing
model. The rest of the configurator (data model, selection UI, pricing,
cart/checkout grouping) does not depend on the compositing prototype and
can proceed against these real assets now; only the compositing
implementation itself waits on the prototype.

**Backend built (2026-09-29), status: done.** A background subagent built
this against the plan above; it was killed mid-task by an unrelated
Bash-tooling outage (a transient server-side classifier failure, nothing
to do with this code) after getting most of the way through — I
(the orchestrating session) verified what it left, found and fixed one
real bug in it, then completed verification directly rather than
re-dispatching. What's actually in `initial-data-seed.ts` now:
- **Wilier Adlar**: real collection ("Wilier"), Frame Size (S/M/L/XL —
  the same unverified-but-plausible sizing convention the other 4 bikes
  already use, not real Wilier geometry, flagged as such), Schaltung
  (Shimano GRX default / SRAM Rival), Farbe (Bottle Green / Stone Dark),
  16 real variants (4×2×2), every variant priced at the real **€3.500**
  — Schaltung has no real price differential from the user, so GRX and
  Rival are priced identically for now, flagged clearly as needing a
  real number, not invented. Both real photos attached as `product.images`,
  each tagged `metadata: { option_title: "Farbe", option_value: "…" }` —
  generic by design (§ above), not Farbe-specific, so a future Schaltung
  photo tags the same way with no new mechanism.
- **Miche Wheelset** and **Zipp 303 XPLR S**: real, separately-sellable
  products (category "Laufräder", newly added), one "Default Title"
  variant each. Zipp gets both real photos (front/rear) in its gallery;
  Miche has none (none were supplied — honest placeholder gallery, same
  as every other unphotographed product). Prices are **clearly-flagged
  placeholders**, not real numbers (no real Miche or Zipp retail price
  was given): Miche €400, Zipp €1.200 — deliberately Zipp-higher (the
  upgrade direction), real SKU-shaped identifiers taken from the supplied
  image filenames (`ZIPP-303-XPS-DBCL`), not invented. **Needs real
  BikeOne purchase prices before this goes live.**
- **Laufradsatz slot data**: the v0/lighter `metadata`-based approach
  PLAN.md §3 authorized (not the full `bike-configuration` module —
  deferred, same treatment as `store-profile` in Task 12), shape:
  `product.metadata.configurable_slots = [{ slot: "Laufradsatz", options: [{ product_id, is_default }] }]`,
  referencing Miche's and Zipp's real product ids. **This is the exact
  shape the frontend task must read** — confirmed stable and correct
  (see bug/fix below).

**Bug found and fixed:** the subagent's original code set this
`metadata` directly on `createProductsWorkflow`'s product-create input.
After reseeding, both the Store and Admin APIs returned `metadata: null`
for the product — while `images[].metadata` on the exact same create
call persisted correctly. Root cause not chased further (not worth a
deep Medusa internals dig for a v0 seed script) — fixed by capturing the
created product's id and setting `metadata` in a follow-up
`updateProductsWorkflow` call instead, which is confirmed reliable.
Re-verified after the fix, against the storefront's own real,
already-used field-selection string (`lib/data/products.ts`'s
`"...,+metadata,+tags,"` — nothing new needed there, it already requests
`metadata`, confirmed by testing that exact string end to end with a
real `region_id`) — both `product.metadata.configurable_slots` and
`images[].metadata` come back correctly.

**Verification:** `npx tsc --noEmit` clean. `make reset-db` (Docker
brought up manually) ran clean twice (once with the bug present, once
after the fix). Verified live against a running backend, using the
storefront's exact product-query field string plus a real `region_id`:
Wilier Adlar returns 16 variants, both real images with correct Farbe
tagging, `metadata.configurable_slots` pointing at Miche's/Zipp's real
ids, and `calculated_price.calculated_amount: 3500` for a sampled
variant. Miche and Zipp confirmed as real, separate, correctly-priced
products via the same API. Did not yet start the storefront/Next.js dev
server or run Playwright against the PDP itself — that's the next
(frontend) task's job, which needs the UI to exist first. All backend
dev-server processes killed after verification, including detached
children found running under `@medusajs/cli/cli.js start --types` from
an earlier, unrelated boot — same recurring pattern this project has
flagged before, killed by exact PID after a plain `pkill -f` pattern
match missed them.

**Frontend built (2026-09-29), status: done.** Built against the backend
above and the real Wilier Adlar/Miche/Zipp seed data, all five pieces from
this task's scope:

1. **Real per-color gallery photos.** `bikeone-gallery/index.tsx` now
   takes the full `product` (not just its title) and matches generically:
   any `product.images[]` entry whose `metadata.option_title`/
   `option_value` equals the shopper's *currently selected* value for
   that option (read via the existing `getOptionValueByTitle` from
   `ProductOptionsProvider`, built for Task 12) is shown as the real
   photo; everything else — every product/option-value with no tagged
   image, which today is every product except Wilier Adlar's Farbe — falls
   through to the untouched placeholder. Nothing is hardcoded to "Farbe"
   or "Wilier Adlar": the match is `image.metadata.option_title` looked up
   generically against whichever option is currently selected, so a future
   real Schaltung photo tagged the same way (`option_title: "Schaltung"`)
   works with no code change — confirmed by the mechanism itself, not by
   guessing, since it's the exact same generic lookup already used for
   Farbe. Verified live: selecting Bottle Green vs. Stone Dark swaps the
   real photo instantly; Trek Domane SL 6 (and every other product) still
   shows the honest "Produktfoto folgt" placeholder, unaffected. The
   product-detail page's own `fields` string (`products/[handle]/page.tsx`)
   needed no change — confirmed live via curl that `product.images[]`
   (with `metadata`) comes back by default even without an explicit
   `+images`/`*images` entry, matching what the backend task already found
   for its own field-selection string.
2. **Laufradsatz slot selector.** `product-actions-wrapper/index.tsx`
   resolves `product.metadata.configurable_slots` (when present — `[]` for
   every other product) against the real Miche/Zipp products by id,
   fetching each one's own region-priced `variants[0].calculated_price`
   (a second, targeted `listProducts({ queryParams: { id: [...] } })`
   call, not an extension of the single-product query, since it's fetching
   *different* products). A new `ConfigurableSlotSelect`
   (`product-actions/configurable-slot-select.tsx`) renders each slot as
   stacked radio-style cards — deliberately distinct from
   `OptionSelect`/`ColorSwatchSelect`'s small buttons/swatches, dashed
   card border, to read as "swapping a real separate product" rather than
   "picking a manufacturer SKU variant" — showing each non-default
   option's price difference as `(that option's live calculated price) −
   (the slot's default option's live calculated price)`, computed in
   `ConfigurableSlotSelect`'s `formatDelta` and again independently in
   `ProductActions`' `slotPriceDelta`/`nonDefaultSlotSelections`, both from
   the same fetched real prices — never a stored number. Confirmed live:
   Zipp shows **+ 800 €** (Zipp's real €1.200 − Miche's real €400,
   both fetched from the live Store API), and the page's running total
   (CTA button and the mobile sticky bar, via a new `priceOverride` prop
   on `MobileActions`) updates from €3.500,00 to €4.300,00 the instant Zipp
   is selected, and back when Miche is reselected. Renders only on Wilier
   Adlar — every other product's `configurableSlots` resolves to `[]`.
   The out-of-scope compositing is honored: switching the wheelset never
   touches the gallery photo; a plain text line under the slot selector
   ("Das Produktfoto zeigt weiterhin die Standard-Ausstattung (Miche
   Wheelset) — eine Vorschau mit Zipp 303 XPLR S folgt.") says so plainly
   instead of faking a composite.
3. **Cart line-item grouping via a shared build id.** `addToCart`
   (`lib/data/cart.ts`) now accepts an optional per-line-item `metadata`
   and passes it straight through to `sdk.store.cart.createLineItem`
   (confirmed via `@medusajs/types`' `StoreAddCartLineItem` that
   `metadata` is a real, supported field — no new mechanism invented).
   `ProductActions.handleAddToCart` generates one `crypto.randomUUID()`
   **only when a non-default slot option is selected** (the Miche/default
   case adds a single, unmarked line item, exactly per PLAN.md §3) and
   awaits the calls **slot item(s) first, base item last** — the reverse
   of the obvious order. This was a deliberate fix after live testing
   surfaced a real failure mode: Zipp's seed stock is genuinely low (a
   real, low placeholder quantity, not "1,000,000 flat" as an unrelated
   cart-item.tsx comment claims for a different product), so a second live
   test run hit Medusa's real out-of-stock rejection on the Zipp
   `createLineItem` call — and with the base-item-first ordering, that left
   an orphaned, build-id-tagged Wilier Adlar line item in the cart with no
   matching Zipp line item and no visible error (an unhandled rejection —
   `isAdding` never reset, no toast). Fixed two ways: (a) slot item(s) are
   added and awaited *before* the base item, so if the upgrade is out of
   stock the whole add-to-cart throws before the base item — and its
   build id — ever gets created, leaving the cart untouched rather than
   half-built; (b) `handleAddToCart` now wraps the whole sequence in
   try/catch/finally, so any failure (stock or otherwise) shows a German
   toast ("Konnte nicht zum Warenkorb hinzugefügt werden — vermutlich ist
   eine der gewählten Komponenten nicht auf Lager.") and always resets the
   button instead of hanging. Re-verified live after the fix, including
   deliberately zeroing Zipp's stock via the Admin API to force the
   failure path again: cart stays empty, error toast shows, CTA resets —
   then restocked and re-verified the success path end to end. This one
   caveat — a slot option out of stock aborts the *whole* add rather than
   partially completing — is a real, intentional trade-off for this
   single-slot MVP, not a rollback/transaction mechanism; it would need
   revisiting if a future bike ever has more than one configurable slot at
   once.
4. **Cart/checkout/order-history grouping UI.** A shared
   `groupLineItemsByBuild`/`getBuildBaseItem` (`lib/util/group-line-items.ts`)
   groups any line-item array (cart or order line items — both carry
   `metadata`) by `metadata.build_id`; every item without one stays its
   own single-item "group" so callers treat both cases uniformly. A shared
   `BuildGroupCard` (`modules/common/components/build-group-card`) renders
   the grouped card ("Custom-Build" pill + the base item's
   `product_title`, from the item whose `metadata.build_slot` is unset —
   per PLAN.md §3, that's always the base line item). Wired into **all**
   of: the cart page (`cart/templates/items.tsx`), the cart-preview list
   reused by the checkout sidebar (`cart/templates/preview.tsx` —
   `CheckoutSummary` renders it on every checkout step, so this covers
   checkout review too, not just the cart page), the order-confirmation
   page (`order/components/confirmation-items/index.tsx`), and the
   account order-history list's inline expandable item view
   (`account/components/order-list/index.tsx`, the actual styled
   order-history surface a shopper sees at `/account/orders` — Task
   10/11's work). **Not reached**: the separate, still-unstyled
   `order/components/items/index.tsx` (Table-based Medusa boilerplate)
   behind `/account/orders/details/[id]` — grouping was intentionally not
   added there, since restyling that generic table is out of scope for
   this task and the styled order-list already gives shoppers a grouped
   view of every order without needing that page. So: cart, checkout
   sidebar, order confirmation, and the real order-history list are all
   done; the separate order-details sub-page is the one surface left
   ungrouped, called out plainly rather than silently skipped.
5. **Compositing correctly not attempted** — confirmed no ad-hoc
   overlay/compositing code was written; selecting Zipp keeps showing the
   base-color bike photo (still GRX/Miche, per the "gap surfaced by the
   real assets" note) with only the plain text note described in §2 above.

**Verification:** `npx tsc --noEmit` clean (both before and after the
add-to-cart-ordering fix). `next lint` shows only pre-existing issues in
files this task didn't touch (`cart.ts`'s already-stubbed gift-card
functions, `global-error.tsx`, `language-select`) — nothing new. Verified
live with Playwright (`/opt/pw-browsers/chromium`) at desktop (1280×1000)
and mobile (390×844): Wilier Adlar's real photos and per-color swap;
Trek Domane SL 6 and Miche Wheelset still show the honest placeholder with
no Laufradsatz selector; the Laufradsatz selector's **+ 800 €** arithmetic
confirmed live against the real fetched prices (Zipp €1.200 − Miche €400);
Miche-selected add-to-cart → one €3.500,00 line item, no group card;
Zipp-selected add-to-cart → two line items grouped under one
"Custom-Build: Wilier Adlar" card, cart total €4.700,00. Ran a real,
complete checkout (cart → address → shipping → test payment → place
order) with Zipp selected end to end: order confirmation shows the same
grouped card with both real line items and the correct total (€4.710,00
incl. €10 shipping); separately registered a real account, repeated the
flow, and confirmed the same grouping renders correctly on
`/account/orders`. Also deliberately reproduced and then fixed the
out-of-stock/orphaned-line-item failure mode described in §3 above, and
re-verified both the failure path (clean error, empty cart) and the
success path afterward. Killed all dev-server processes by exact PID
after verification, including the detached `@medusajs/cli/cli.js start
--types` and `next-server` children a plain `pkill -f` pattern has missed
before on this project.


### Task 14 — TriCon mock + sync inspection screens (in progress)

Started 2026-10-29, target 2026-11-13 (test phase on a dedicated Linux
server from mid-November). Plan:
`planning/3-Architecture_Tech_Stack/tricon-mock-plan.md`; wire contract
shared by mock and client:
`planning/3-Architecture_Tech_Stack/tricon-mock-contract.md`.

Decisions: stateful Node/Fastify mock (`backend/apps/tricon-mock`, JSON
state file, no native deps) instead of WireMock, because uploaded orders
and edited stock must flow back on later calls. One TriCon connection
covers both stores (confirmed by the user), so `Filialname`-based
branch functions apply. Mock UI is for the developer only (sync
verification, occasional stock edits).

Status is updated below as parts land.

**Shop side (2026-10-29): built and verified end-to-end against the mock.**
`TridataClient` (`src/lib/tridata/client.ts` + `soap.ts`) implements the 12
contract functions with hand-built SOAP 1.1 envelopes, `fast-xml-parser`
with entity processing off and DOCTYPE responses rejected (XXE), typed
fault/transport/response errors and a request timeout. Config comes from
`TRIDATA_ENDPOINT_URL` (or `TRIDATA_WSDL_URL` minus `?wsdl`) plus
`TRIDATA_IDENTIFY_GUID`; without both, jobs/subscribers skip with one info
log. New modules `tridata-sync` (`TridataProductMap` per variant,
`TridataOrderMap`, append-only `TridataSyncLog`, `TridataSyncCursor` for
LastChange watermarks/run state) and `tridata-stock-snapshot` (float
quantities per inventory item x location), with read-only links to
variant/order/inventory item/stock location. Workflows in
`src/workflows/tridata/`: link-products (SKU matching per contract),
sync-stock (delta via cursor, `InventoryLevel.stocked_quantity =
floor(MengeVerfuegbar) + reserved` through Medusa's batch inventory-levels
workflow, hash-skip of unchanged rows), upload-order (idempotent, backoff
retry, never blocks placement; "already exists" fault counts as sent),
mark-paid, cancel/storno, order-state poll. Subscribers on `order.placed`,
`order.canceled`, `payment.captured`; jobs for stock (cron
`TRIDATA_STOCK_SYNC_CRON`, default every minute), order states (5 min) and
upload retries (2 min, max 48 attempts). Every TriCon call writes a sync-log
row carrying the same correlation id as the `[tridata]` log line. Admin:
`/admin/tridata/*` API and a "TriCon Sync" page (overview + run-now
buttons, sync log, orders with retry, stock snapshot) plus an order-detail
widget. E2E against the mock: 62/62 variants linked, full stock sync moved
103 inventory levels to TriBike's values, a stock edit in the mock arrived
via delta, order #1 uploaded with correct IDs/paid flag, re-upload
idempotent, `Geliefert` state pulled back, injected failures logged without
advancing the cursor.

Security/legal review fixes (same day): `Filialname` only from a real
`pickup` fulfillment set whose location is in `TRIDATA_BRANCH_MAP` (no
customer-writable metadata); `.env.template` ships empty TriCon values and
`make setup` fills in the mock defaults; in production the mock GUID and
non-https endpoints are refused unless `TRIDATA_ALLOW_INSECURE_ENDPOINT=true`
(test server only). An "already exists" fault now sets the new `conflict`
status (admin review, never auto-retried) instead of `sent`; uploads take a
per-order in-process lock, the retry job skips attempts younger than the
client timeout, and `TRIDATA_ORDER_ID_OFFSET` separates WebShopOrderID
ranges per environment (the value sent is stored). Variants that lose their
TriBike link get 0 available stock at mapped locations, any link change
resets the stock cursors, and the first stock run after 03:00 is a full
sync; duplicate SKUs/match keys are reported as conflicts and unmatched
shop SKUs are shown on the admin Overview. Stock rows with missing
quantities fail the run, LastChange is compared as timestamps, SOAP
responses are capped at 20 MB, error logs are scrubbed (email, phone, GUID),
phones are only sent with `TRIDATA_SEND_PHONE=true`, and `tridata_sync_log`
is purged daily after `TRIDATA_SYNC_LOG_RETENTION_DAYS` (30).

Conflict resolution (same day): `POST /admin/tridata/orders/:id/resolve`
with `mark_sent` (admin confirmed the TriBike record is this order; the paid
flag is re-sent if paid) or `reupload_with_new_id` (new WebShopOrderID in a
separate band, `display_id + offset + bump * 100000000`, checked against
existing maps, then uploaded again). Both are confirm-prompted buttons on the
Orders tab and the order widget, and both are logged in `TridataSyncLog` with
the admin user id. E2E via the Store API with fake customers
(`tricon-test-1/2@example.com`, system payment provider temporarily enabled
for the DE region, then reset to SumUp-only): both orders were uploaded on
`order.placed` unpaid; an admin capture -> `payment.captured` ->
`UploadOrderChangeBezahlt` -> paid in the mock; an admin cancel ->
`UploadOrderChangeStorno` -> `StorniertExtern`, pulled back by the state
sync; a forced conflict was resolved both ways (WebShopOrderID 2 kept, then
re-issued as 100000002). Dev order #1 was not touched; test orders #2
(pending, captured) and #3 (canceled) remain in the dev DB.

TriBike state -> Medusa order (same day): the order-state sync now also
applies states to the Medusa order (`steps/apply-tribike-states.ts`).
`Geliefert` creates a fulfillment for all unfulfilled items through
`createOrderFulfillmentWorkflow` (no notification; location from the
shipping option's fulfillment set, else Filialname, else the first mapped
branch) and marks it delivered. `Teilgeliefert`/`Abgelehnt`/`StorniertTriData`
only set an `attention` flag with an admin alert (no auto-cancel), and
`Neu`/`InBearbeitung`/`StorniertExtern` change nothing. Applied state, apply
errors and pending re-runs live on `TridataOrderMap`; never-applied final
states are backfilled. E2E: dev order #1 (Geliefert) became fulfilled +
delivered at Oldenburg; test order #2 showed the Teilgeliefert and then
Abgelehnt alerts and stayed unchanged in Medusa. Inventory: the fulfillment
lowered stocked and reserved by the same quantity, and a forced full TriCon
stock sync afterwards found all 124 rows unchanged, so there is no double
count.

**Catalog sync: sizes, texts, weights (2026-12-01).** The mock now models one
Artikel per product and Schaltung with Kombis Farbe x test size, `DownloadGroesse`,
test weights and `[TriCon-Mock]` descriptions (contract "Catalog model"; reset can
keep orders). Client: `downloadGroesse()`, Kombi `Groesse`/`Farbe`, Artikel texts,
`Gewicht`, `Hersteller`, `Modelljahr`. `syncTridataCatalogWorkflow`
(`POST /admin/tridata/sync-catalog`, `{ "dry_run": true }` default): download ->
`steps/sync-variants.ts` (pure planner `helpers/plan-variants.ts`) ->
`steps/sync-product-details.ts` (`helpers/plan-details.ts`, `lib/text/strip-html.ts`)
-> `link-products`. Mapping Artikel -> product in `metadata.tridata_artikel`
(dev: `scripts/assign-tridata-artikel-from-mock.ts`). Decisions:
`planning/3-Architecture_Tech_Stack/decisions.md`. Dev run 2026-12-01 (backup
first): 44 products got the size option, 287 variants took over the first size,
1084 new size variants, 1371 linked, stock synced (2742 levels), 44 descriptions,
1371 weights; the second run changed nothing. The 62 links of the old draft seed
products were removed (their Kombis are gone from the mock). Geometry and grouped
equipment: `scripts/import-bike-details.ts` from manufacturer files (none real yet;
`cervelo-s5.json` is an example file, imported in dev with `allow-example`). No admin
button yet for the catalog sync (API only).

Open: Click & Collect is deferred until the real TriCon endpoint (no pickup
fulfillment set, every order goes out as `Versand`); checkout stock re-check
(`DownloadStockByArtikel`) is in the client but not wired into checkout; the
admin page and widget have not been checked visually in a browser.

### Task 15 — Category structure Fahrräder / Komponenten / Zubehör

Done 2026-11-16, not committed yet. Plan:
`.working-files/category-structure/plan.md`; the tree, handle rule and
TriData mapping rule are in `planning/3-Architecture_Tech_Stack/decisions.md`
("Product categories").

- Migration script `src/migration-scripts/restructure-categories.ts` (runs
  after `initial-data-seed.ts`, idempotent) renames the flat categories to
  German names with ASCII handles, creates the parents Fahrräder and
  Komponenten and turns Accessories into Zubehör.
- Storefront: `lib/util/category-tree.ts` (self-check:
  `node scripts/check-category-tree.mjs` in `apps/storefront`) hides empty
  categories in the menu, mobile menu and footer. Desktop menu has a CSS-only
  dropdown per top-level category, the mobile menu `<details>` groups.
  Category pages list all descendant products, build the breadcrumb from the
  real parents and show subcategory chips on parent pages.
- `getCategoryByHandle` decodes percent-encoded route params.
- The Store API's `*products` on categories only returns published products,
  so drafts don't make a category look non-empty. Because of that, Komponenten
  (Laufräder) and Mountainbikes are hidden today: their only products
  (Miche, Zipp 303, Stumpjumper) are dev-seed products the WooCommerce import
  set to draft.

### Task 16 — Legal compliance before go-live

Part A code done 2026-11-16, not committed, awaiting `legal-security-reviewer`
(checkout and order e-mail touch customer data). Plan:
`.working-files/legal-compliance/plan.md`; open owner decisions are in
`TODO.md`.

- Pages `/agb`, `/widerrufsrecht`, `/kontakt` (drafts), Impressum link,
  company data in `lib/data/company.ts`.
- "inkl. MwSt., zzgl. Versand" next to prices, manufacturer/safety section on
  the product page (GPSR, data from `collection.metadata` and
  `product.metadata`), 30-day return and Click & Collect claims replaced by
  honest wording, checkout button and legal links, registration and newsletter
  wording.
- Backend: notification module in `medusa-config.ts` (`notification-local` in
  dev, real provider via `NOTIFICATION_*` env vars) and an `order.placed`
  subscriber (`src/subscribers/order-placed-confirmation.ts`, workflow in
  `src/workflows/order-confirmation/`) that sends the confirmation with the
  Widerrufsbelehrung and form. No real provider yet, so nothing is sent in
  production.
- No cookie banner needed today; cookie/storage text for the Datenschutz is in
  `.working-files/legal-compliance/cookie-inventory.md`.
- First `legal-security-reviewer` pass (verdict: needs changes, blocking for
  go-live) in `.working-files/legal-compliance/review-2026-11-16.md`. Code
  findings fixed the same day, second review still to do:
  `src/migration-scripts/setup-german-vat.ts` (19 % rate, tax-inclusive price
  preferences; fake cart verified, TriCon upload sends gross only), AGB § 2/§ 3
  with the confirmation e-mail as acceptance, Widerrufsbelehrung verbatim with
  a separate "Hinweise" section and a phone number, newsletter hidden by
  default, shared shipping-cost wording and "Gesamt inkl. MwSt." labels,
  order list without the fake return button, central
  `lib/data/legal-links.ts` and a checkout footer, backend start fails in
  production without a mail provider (`NOTIFICATION_ALLOW_NONE=true` for test
  servers) and without `STOREFRONT_URL`, e-mail with seller footer and billing
  address. Still open: owner decisions in `TODO.md`.
- Second review (same day, still needs changes) and round 3
  (`.working-files/legal-compliance/plan-round3.md`): confirmation e-mail is
  retried 3 times and the result stored in `order.metadata.confirmation_email`,
  admin resend route `POST /admin/orders/:id/resend-confirmation`, e-mail totals
  with discount fixed (`item_discount_total`; the old e-mail also printed
  "Rabatt: -0,00 €" on every order), cart totals use the gross item discount
  and show a free-shipping code on the shipping row (order details page now
  uses the same `CartTotals`), the order page no longer says the e-mail was
  sent or promises a shipping mail, mail and SumUp start guards run only at
  `medusa start`, warnings in `setup-german-vat.ts`. A third review is pending.

## Later milestones (not started)

- **Task 13 follow-ups, surfaced by the frontend work:** (1) the separate,
  still-unstyled `/account/orders/details/[id]` page
  (`order/components/items/index.tsx`, Table-based Medusa boilerplate)
  never got the `build_id` grouping the styled cart/checkout/order-history
  surfaces did — restyling that whole page was out of scope here, and the
  styled order-history list already gives shoppers a grouped view without
  it. (2) The add-to-cart ordering fix (slot item(s) added and awaited
  before the base item, so an out-of-stock upgrade aborts the whole add
  rather than leaving an orphaned line item) is a clean fix for *one*
  slot, not a real rollback/transaction mechanism — if a future bike ever
  gets more than one configurable slot at once, a partial failure (slot A
  added, slot B out of stock) would need real handling, not just
  reordering.
- Fix the Task 3 Next.js production-build issue (`/404` `/500`
  prerender crash) — needed before any real deploy, not needed for
  local dev.
- Finish SumUp activation once sandbox credentials exist — see Task 5.
- TriCon/Tridata SOAP integration itself — in progress against a
  stateful mock instead of WireMock, see Task 14; real sandbox when
  Tridata grants access.
- **Real Click & Collect order fulfillment — directly tied to TriCon
  order sync, not a separate blocker.** Task 11 built the honest part
  (preferred-store selection, real and working). Per
  `planning/3-Architecture_Tech_Stack/tricon-integration-notes.md`
  ("`Filialname` confirms the design"), the `order-fulfillment-extension`
  module's `pickup_store_id` field maps directly onto TriCon's
  `Filialname` field on the same `UploadOrder` call that order sync
  already needs to make — i.e. building TriCon order sync (Task 6) and
  enabling real pickup routing are largely the *same* piece of work, not
  two independent blockers to schedule separately. That mapping is
  itself gated on the still-open "one interface for all branches vs.
  one per branch" question to TriData support in the same doc — **ask
  this alongside the WSDL/`IdentifyGuid` access request**, since it
  decides whether `Filialname`-based per-store routing is even available
  on this TriBike install before any of this can be built.
  Beyond that shared piece, still needed: a pickup fulfillment set/
  shipping option registered in Medusa so `Shipping`'s existing
  `_pickupMethods` code path (cart/checkout, Task 10) has something real
  to render, the `tridata-stock-snapshot` module (Task 12 §2 above) for
  genuine per-store availability in the store-select component instead
  of nothing, and a decision on the bike-fitting-appointment feature the
  wireframe sketches (needs a real booking/contact channel, not built
  anywhere yet). Also: fix the homepage hero copy flagged at the end of
  Task 11 once this lands (or sooner, since it's currently an honesty
  regression against Task 10/11's Click & Collect messaging elsewhere).
- GDPR/legal compliance features (route through `legal-security-reviewer`
  before merge)
- **Real newsletter signup.** The footer's `NewsletterForm` (Task 7,
  `newsletter-form/index.tsx`) is currently a UI-only placeholder — on
  submit it just flips local state to show a static "confirmation email
  sent" message, with no email/newsletter provider wired up and nothing
  actually sent. This matches the wireframe's own static-confirmation
  behavior, so it's not a bug. A real implementation needs an actual
  email/newsletter provider integration (e.g. Klaviyo, Mailchimp, or a
  custom Medusa module) plus double opt-in, required for GDPR
  compliance on a German site.
- Testing & QA (roadmap phase 9)
- CI/CD (roadmap phase 10) — no GitHub Actions workflow exists yet for
  build/test; `gh` CLI is unavailable in this environment so CI status
  couldn't be checked directly
- Hosting decision (roadmap phase 3's one open item) — blocks deploy,
  not local dev
- Containerize the Medusa backend/worker (per the original
  local-dev-setup.md compose shape) once there's a reason to (e.g.
  staging environment parity)
- Mobile header layout: the mobile-only icon cluster in `Nav`
  (search/language/store/cart, `nav/index.tsx`) currently lays out as a
  horizontal row; it should default to one item per row instead. Flagged
  by the user alongside the desktop header height fix (Task: desktop
  header too tall) but explicitly deferred — needs its own mobile-layout
  pass rather than being folded into that fix.

## Notes / decisions log for this plan

- 2026-09-25: repo assessed — planning-only, zero application code, no
  PLAN.md, no PRs/issues reachable (`gh` CLI not installed in this
  environment). Chose the walking-skeleton milestone above as the
  highest-value next step: it's the explicit, unblocked next roadmap
  phase (6+7), and every later milestone depends on it existing first.
- 2026-09-25: walking-skeleton milestone executed. Backend (Medusa v2)
  fully works dev + build. Storefront (Next.js) fully works in dev
  (the actual smoke-test path) but has a known, isolated production
  `next build` failure — see Task 3 above. No sub-agent delegation tool
  was available in this session (this run was itself already a spawned
  subagent at the nesting limit), so scaffolding/verification was done
  directly rather than delegated, with the same
  verify-before-trusting-output discipline the delegation step would
  normally apply.

### Task 17 — Brevo for order confirmation e-mail

Plan: `.working-files/brevo-email/plan.md`; account/DNS steps: `BREVO_SETUP.md`;
provider comparison: `EMAIL_SETUP.md`.

- Done 2026-11-17: custom notification provider `src/modules/brevo` (Brevo
  REST API via `fetch`, no new dependency; subject + html + text, `replyTo`,
  errors with status/code only, no attachments/templates), `reply_to` option
  wired from `NOTIFICATION_REPLY_TO` in `medusa-config.ts`, 8 unit tests.
- Open: Brevo account + domain authentication (`mail.bike-one.dev`), API key
  in the dev server's `.env`, test order, then the paid plan and production
  domain before go-live. Bounce/complaint webhooks and newsletters are later.

- 2026-11-17: customer accounts now require e-mail confirmation
  (`authVerificationsPerActor`); `src/subscribers/auth-verification-requested.ts`
  sends the German activation mail (only to the auth identity's own address,
  one per minute per address); `src/lib/link-guest-orders.ts` moves guest orders
  with the same verified address onto the account before `GET /store/orders`
  (at most every 5 minutes per customer); `POST /store/customers` must use the
  identity's own address. Open items: `TODO.md`, "Account activation".
- 2026-11-17 (later): activation confirms only with the issuing login
  (`requireOwnVerification`, storefront `activateAccount`), in-memory rate limits
  per visitor address (`src/lib/rate-limit.ts`), `resendActivationEmail` with a
  cookie-held token, jobs `auth-unverified-cleanup` (7 days, dry run via
  `AUTH_CLEANUP_DRY_RUN=true`) and `notification-retention` (activation mails,
  7 days). Open items: `TODO.md`.


### Task 18 — Design system in the storefront (design-system Stage 2)

Plan and notes: `.working-files/design-system/plan.md` (Stage 2), `notes-stage2.md`.

- Done 2026-11-30 (Stage 2.1, 2.2, 2.3, 2.5, 2.6, 2.7; not pushed): the shop takes
  its tokens, dark scheme, Tailwind preset and fonts from `design-system/` (1.2.0) as
  synced copies in `src/styles/design-system/` (`npm run design:sync`); `--bo-*` are
  aliases. WCAG AA colour fixes (axe: 204 contrast failures on 20 views before, 0 after,
  light and dark). Fonts: Space Grotesk + Inter via `next/font/local`, no Google fonts,
  `font-mono` became `tabular-nums`. Icons and share image from the website, theme-color
  `#121212`. `npm run lint` starts with `scripts/design.mjs` (synced copies, no Google
  fonts, colour ratchet `design-baseline.json`); `make shop-design`.
- Hero (2026-11-30, plan `.working-files/shop-hero-and-website-link/plan.md`): the website's
  poster (wide and portrait crop, `public/images/hero-poster*.jpg`, art-directed `getImageProps`),
  its scrim tokens and button recipe; white text measured against the lightest pixel behind it:
  1440 h1 13.96:1, eyebrow 14.12, lead 8.58, ghost button 18.39; 390 h1 6.78, eyebrow 6.52, lead
  5.47, ghost 15.94 (need 4.5, h1 3). Screenshots `backend/apps/storefront/review/hero/`.
- Link to the website (same plan): the logo stays the shop home; "Service & Termine" in the
  desktop header (left of search) and at the top of the mobile menu, the website host in the
  footer's bottom row, all `WEBSITE_URL` (picked by the shop's `NEXT_PUBLIC_BASE_URL`, see below). `npm run links` checks them on
  a running shop (dev and prod origin verified 2026-11-30).
- Aligned with the website (2026-11-30, owner decisions in `design-system/docs/guidelines.md` 12a; notes
  `.working-files/design-system/notes-stage2-align.md`; this closes 2.4): Tailwind `text-*`/`rounded-*` map onto
  the `--text-*`/`--radius*` tokens, body `--text-base`, nothing below `--text-1`; headings Space Grotesk 700 by
  role (h1 `--text-h1`, h2 `--text-h2`, h3 `--text-9`, card titles `--text-8`), no weight 500; dark footer and
  category bar; `.btn`/`.btn--ghost`/`.link` recipes; one start edge for the whole shop (`.page-gutter`: full width, 1rem / from 48rem 1.5rem; owner variant B, no centred container), header bar exactly `--header-h`, product brand line as the website eyebrow;
  global focus ring; 44px touch targets. `scripts/design.mjs` ratchets font sizes, radii and `ch` widths too
  (334 / 46 / 7 before, all 0). axe contrast 0 on 18 views. Screenshots `backend/apps/storefront/review/align/`.
- Open: the owner's look at `review/align/` and `review/design-stage2/` (git-ignored), proposed tokens
  (`--radius-sm`, `--shadow-overlay`, z steps for drawers) in the align notes, and `next lint`'s 11 older errors
  (untouched files).

### Task 19 — One source for store and company facts (`business-data/`)

Plan: `.working-files/single-source-data/plan.md`.

- Done 2026-11-30 (steps 1-4; not pushed): `business-data/` holds company, stores, regular and
  special hours; `make data-sync` copies the generated module into the website, the shop
  (`src/lib/data/business.generated.ts`) and the backend (`src/lib/business.generated.ts`).
  Shop: `stores.ts`, `company.ts`, footer, picker, `/standorte`, `/kontakt` read it, special
  hours from today (Europe/Berlin) up to 60 days ahead; the (main) pages render per request
  (the layout reads cookies), so special hours follow the date without a deploy. Website links
  (Impressum, Datenschutz, Termin buchen) follow the shop's `NEXT_PUBLIC_BASE_URL`: the production shop
  origin links the production website, any other the dev one (was `NEXT_PUBLIC_SITE_ENV` until the
  legal-security review: a production build without it linked the noindex dev site from Impressum).
  `npm run design` fails on a stale copy or a store fact written as a literal in `src/`.
- Backend: the order and activation e-mails take company and seller data from the module, the
  seed its stock locations (`src/lib/store-locations.ts`); `make sync-locations` updates the
  stock locations of an existing database (address, phone, `metadata.email`, matched by name;
  never creates or deletes). Not yet run against the dev database.
- Company phone: none exists (owner); legal texts and the printed order use the Oldenburg
  (seat) store number, the order help text both store numbers. Reviewer to confirm.
