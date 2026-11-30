# One source for store and company facts

Owner request (2026-11-30): opening hours are defined in many places; plan a single source of truth, and find other facts that belong in
one place. Status: plan approved by the owner's answers (end of file), implementation next.

## Inventory (2026-11-30, branch website-import, 7d17540)

Opening hours (4 copies, all equal today):

| Where | Form | Used by |
|---|---|---|
| `website/src/content/stores/{oldenburg,osnabrueck}.json` | structured: `hours[] {label, short, days[], opens, closes}`, `closed` | store cards, booking pages and their meta description, footer (`shortHours`), JSON-LD `openingHoursSpecification` |
| `backend/apps/storefront/src/lib/data/stores.ts` | one string, `"Mo–Fr 10:00–18:00, Sa 10:00–14:00"` | store picker, `/standorte`, store map, store select, `/kontakt` |
| `backend/apps/storefront/src/modules/layout/templates/footer/index.tsx` | hard-coded JSX text (comment in stores.ts: "separately hardcoded, untouched") | shop footer |
| `wireframes/*.html`, `planning/`, `.working-files/` | prose | design reference only, not shipped: leave alone |

Store address, phone, e-mail, coordinates (5 copies), with three spellings of one street:

| Where | Street spelling | Also holds |
|---|---|---|
| website store JSON | `Rheinstraße 16` (decision d37) | phone, `phoneTel`, email, lat/lng, booking path and eTermin URL |
| storefront `stores.ts` | `Rheinstr. 16` | phone, email, lat/lng (same values, copied by hand) |
| storefront footer JSX | `Rheinstr. 16` | phone, email |
| backend seed `initial-data-seed.ts` (stock locations) | `Rheinstr. 16` | phone, email in `metadata` |
| company data (below) and the Impressum | `Rheinstrasse 16`, "26135 Oldenburg (Oldb)" | |

Company facts (3 copies plus the legal texts):

| Where | Holds |
|---|---|
| `website/src/lib/site.mjs` | `LEGAL_NAME`, `INFO_EMAIL` |
| `backend/apps/storefront/src/lib/data/company.ts` | name, street, city, email, phone ("OWNER TO CONFIRM") |
| `backend/apps/backend/src/workflows/order-confirmation/build-email.ts` | `COMPANY` (copy of company.ts, "change both") and `SELLER` (HRB 220546, USt-ID, managing director) |
| `website/src/content/legal/impressum.md`, `datenschutz.md` | the same facts inside the lawyer's text (Datenschutz writes the phone `0441 984 89483`) |

Cross-site URLs (each app hard-codes the other's origin):

| Where | Value | Problem |
|---|---|---|
| `website/src/lib/site.mjs` `SHOP_URL` | dev or prod shop by `PUBLIC_INDEXABLE` | fine, but only the website knows both shop origins |
| storefront `modules/home/components/hero/index.tsx` | `https://bike-one.org/termin-buchen/` | the dev shop links the production website |
| storefront `lib/data/legal-links.ts` | `https://bike-one.org/impressum/`, `/datenschutz/` | same |

Tests repeat values on purpose (`website/test/page-text.test.mjs`, `hit.test.mjs`, `maps.test.mjs`, backend `build-email.unit.spec.ts`). After the change they
should read the expected values from the source where they check "the page shows the store's data", and keep literals only where they test a
formatter.

## Risks today
- Change the hours in one place and the shop footer, the shop's store pages, the website and Google (JSON-LD) disagree. Nothing checks it.
- Osnabrück is closed on Monday, Oldenburg is not: a string copy (`"Mo–Fr"`) is easy to paste into the wrong store.
- The shop uses a string, so it cannot render structured hours, mark "today", or emit JSON-LD.
- Holiday or special hours (Christmas, inventory) have no place anywhere.
- Medusa stock locations are seeded once; a later address or phone change in a file never reaches the database (pickup, order e-mails).

## Target

One folder at the repository root holds the facts; every app gets a generated, committed copy; each app's existing gate fails when its copy
differs from the source. This is the pattern the design system already uses (`design-system/scripts/sync.mjs`, the website `design` check,
the storefront design check), for the same reason: Cloudflare Pages builds `website/` as its root and cannot read files outside it, and the
Medusa build should not reach outside its app either.

Owner decision (2026-11-30): its own folder at the repository root, `business-data/`, NOT inside `design-system/` (static facts are not
design). It copies the design system's pattern (source, build, sync, check, version, CHANGELOG, `.nvmrc`, `make` targets) but shares no code
with it. Cloudflare Pages watch paths of the website must add `business-data/**` (owner, `docs/LAUNCH.md`).

### The source: three hand-edited files in `business-data/data/` (validated by `npm run check`)

Split by how often they change, so the owner edits a small file: `company.json` (rarely), `stores.json` (address, phone, regular hours),
`special-hours.json` (holidays, closures, changed hours: the file edited most, see below).

`company.json` and `sites`:

```json
{
  "company": {
    "legalName": "BikeOne GmbH", "street": "Rheinstraße 16", "postalCode": "26135", "city": "Oldenburg",
    "email": "info@bike-one.de",
    "register": "Amtsgericht Oldenburg HRB 220546", "vatId": "DE366536184", "managingDirector": "Marvin Wilczura"
  },
  "sites": {
    "website": { "dev": "https://bike-one.dev", "prod": "https://bike-one.org" },
    "shop":    { "dev": "https://shop.bike-one.dev", "prod": "https://shop.bike-one.org" }
  }
}
```

The production origins are one value each, so a later move to `.de` (owner: possibly) is a one-line change plus a sync. No company phone: the
owner says each store has its own number (Oldenburg 0441 984 894 83, Osnabrück 0541 440 952 84); places that today show "the company's"
number (shop `company.ts`, order e-mail) show the store numbers instead, or the Oldenburg number where the legal text names the seat; the
legal-security reviewer checks the Widerrufsbelehrung wording.

`stores.json`:

```json
{
  "stores": [
    {
      "id": "oldenburg", "order": 1, "name": "Oldenburg",
      "street": "Rheinstraße 16", "postalCode": "26135", "city": "Oldenburg", "country": "DE",
      "phone": "0441 984 894 83", "phoneTel": "+4944198489483", "email": "OL@bike-one.de",
      "lat": 53.13903, "lng": 8.22985,
      "bookingPath": "/termin-buchen-oldenburg/", "bookingUrl": "https://www.etermin.net/bike-one",
      "hours": [
        { "days": ["Mo", "Tu", "We", "Th", "Fr"], "opens": "10:00", "closes": "18:00" },
        { "days": ["Sa"], "opens": "10:00", "closes": "14:00" }
      ]
    }
  ]
}
```

Street per store (owner): Oldenburg `Rheinstraße 16`, Osnabrück `Lengericher Landstraße 30`. Every app writes these, no `Rheinstr.` or
`Rheinstrasse` outside the legal texts.

`special-hours.json` (owner: special dates must be easy to manage):

```json
{
  "special": [
    { "stores": ["oldenburg", "osnabrueck"], "from": "2026-12-24", "to": "2026-12-26", "closed": true, "note": "Weihnachten" },
    { "stores": ["osnabrueck"], "date": "2026-12-31", "opens": "10:00", "closes": "13:00", "note": "Silvester" }
  ]
}
```

- One entry per occasion, for one or both stores, a single `date` or a `from`/`to` range, `closed` or `opens`/`closes`, a short `note` shown to
  visitors. The check rejects overlapping entries for a store, unknown store ids, `to` before `from`, and entries more than 18 months ahead.
  Past entries may stay in the file; nothing shows them. `business-data/README.md` has a copy-paste example for the owner.
- Shown where the regular hours are shown, only entries from today up to 60 days ahead: website store cards, booking pages and footer, shop
  footer, store picker and `/standorte` ("Abweichende Öffnungszeiten: 24.–26.12. geschlossen (Weihnachten)"). JSON-LD gets
  `specialOpeningHoursSpecification`.
- Static site caveat: the website filters by build date, so an entry appears only after a build and a past one disappears only after the next
  build. Fix in the plan: (a) each special entry also renders its dates, so a stale line still reads correctly, and a tiny inline script hides
  entries whose end date has passed (no request, works under the CSP); (b) optional, owner: a Cloudflare Pages deploy hook called daily
  (cron) so the site rebuilds every night. The shop renders per request or revalidates daily, so it follows the date by itself.

- Hours are data only: days and times. Every German text ("Montag bis Freitag", "Mo–Fr", "Sonntag geschlossen", "10:00–18:00 Uhr",
  "24.–26.12. geschlossen") is made by ONE formatter in `business-data/` (`hours.mjs`, pure, unit-tested) and shipped with the copies, so the
  website, the shop footer and the shop pages cannot word it differently. `closed` is derived (the days not listed), not stored.

### Generated copies

| App | Copy | Replaces |
|---|---|---|
| website | `src/content/stores/*.json` (same collection, same schema plus the formatted labels) and `src/lib/business.mjs` (company, sites) | the hand-written store JSON; `LEGAL_NAME`, `INFO_EMAIL`, `ORIGIN`, `SHOP_URL` origins in `site.mjs` (the switch by `PUBLIC_INDEXABLE` stays there) |
| storefront | `src/lib/data/business.generated.ts` (typed) | `STORES` data in `stores.ts` (the type and the localStorage key stay), `COMPANY` in `company.ts`, the footer's text, the `bike-one.org` URLs in the hero and `legal-links.ts`. Owner: dev shop links bike-one.dev, production shop the production website. The storefront has no variable for that today: new `NEXT_PUBLIC_SITE_ENV=dev|prod` (default `dev`, so a forgotten variable never points a dev shop at production), picks `sites.website.dev` or `.prod`; `.env.template` and `check-env-variables.js` updated |
| backend | `src/lib/business.generated.ts` | `COMPANY` and `SELLER` in `build-email.ts`, the stock location data in the seed |

### Checks
- `business-data` `npm run check`: the three files against their schema (every store has hours, times `HH:MM`, opens before closes, `phoneTel` is
  `phone` in E.164, coordinates inside Germany, unique ids and booking paths), formatter tests.
- website `design` check: every generated file byte-equal to the source build (as for the tokens). `seo` keeps checking the JSON-LD hours.
- storefront design check (`scripts/design.mjs`): the generated file byte-equal, and no store fact as a literal in `src/` outside it (a small
  denylist built from the source: the phone numbers, the store e-mails, "Rheinstr", "Lengericher", time ranges `\d\d:\d\d–\d\d:\d\d`).
- backend: a unit test that the seed and the e-mail read the generated module; the same literal scan over `apps/backend/src`.
- Legal texts are never generated (the lawyer's wording stays as it is). Instead the website `seo` check, or a new small assertion, reports
  when `impressum.md` or `datenschutz.md` lacks the register number, USt-ID, managing director or street of the source, so a changed fact cannot be
  missed in the legal pages. Spelling differences inside the legal text are reported to the owner, not fixed by us.

### Database
- The seed reads the generated module, so a fresh database gets the current facts.
- An existing database (dev now, production later) does not change on its own. Add an idempotent script `make sync-locations` (Medusa exec
  script) that updates the two stock locations' address, phone and `metadata.email` from the module and prints what it changed. It only
  updates, never deletes; it runs only when someone calls it. Long term the planned `store-profile` module (schema-design.md) replaces the
  metadata, still fed from the same source.

## Steps (each one commit, gates green)
1. `business-data/` (root): `data/{company,stores,special-hours}.json`, `scripts/{build,check,sync}.mjs`, `hours.mjs` formatter and tests,
   README with the owner's editing guide, version 1.0.0, CHANGELOG, `.nvmrc`; root `Makefile`: `make data` (check + test), `data-sync`.
2. Website: sync, the store collection reads the generated JSON, `shortHours` and the card and booking labels come from the formatter, `site.mjs`
   takes company and origins from `business.mjs`; tests read expected values from the copy; legal-facts assertion. Output must be byte-identical
   except the agreed street spelling (question 2), proven by a diff of `dist/` before and after.
3. Storefront: generated module, `stores.ts` and `company.ts` read it, footer renders from `STORES`, hero and legal links use the origins; the
   shop can show structured hours (same German labels as the website). Design check extended with the literal scan.
4. Backend: e-mail and seed read the generated module; `make sync-locations`; unit tests.
5. Docs: `business-data/README.md`, root CLAUDE.md repo layout, website and storefront AGENTS/CLAUDE notes ("change facts in one place, then `make data-sync`"),
   decision rows (website ledger, PLAN.md task), TODO for the legal text differences. Delete this folder when done.

Delegation as before: `astro-architect` for 1 and 2, `expert-developer` for 3 and 4, `legal-security-reviewer` on the e-mail and legal-facts
change (company data in a legally required e-mail).

## Other candidates found, not part of this plan unless the owner wants them
- Navigation labels and paths shared by both sites ("Termin buchen", "Service", "Beiträge"): could move into the same source later; low risk today.
- Brand list: the website `brands` collection and the shop catalogue are separate on purpose (the shop's comes from Medusa).
- The Widerrufsbelehrung text exists twice (storefront page and the order e-mail, "keep in sync" comment): legal text, same rule as above, a check that
  both are equal rather than generated. Worth a separate small task.
- Social links: none in the code today.

## Owner answers (2026-11-30)
1. Own folder at the root, not the design-system folder: `business-data/`.
2. `Rheinstraße 16` for Oldenburg only; Osnabrück keeps `Lengericher Landstraße 30`.
3. Dev shop links `.dev`, production shop links `.org` (possibly `.de` later: one value in `company.json`).
4. Special hours: yes, defined in one easy-to-edit place (`special-hours.json`) and shown.
5. Oldenburg and Osnabrück have different phone numbers; there is no separate company number.

## Still open (owner)
- Daily rebuild of the website (Cloudflare deploy hook + cron) so special hours appear and disappear on time without a push.
- Cloudflare watch path `business-data/**` for the website project.
