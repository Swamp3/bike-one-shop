# BikeOne business data

One place for the facts that appear on more than one site: the company data, the two stores (address, phone, e-mail, opening hours) and
the special opening hours (holidays, closures). Edit the three files in `data/`, run one command, and the website, the shop and the
backend all show the same thing. Nothing here is design: colours and fonts live in `design-system/`.

## Folder map

| Path | What |
| --- | --- |
| `data/company.json` | The company (name, address, register, VAT ID, managing director, e-mail) and the web addresses of the website and the shop (development and production). Changes rarely |
| `data/stores.json` | The two stores: address, phone, e-mail, map position, booking page, regular opening hours |
| `data/special-hours.json` | Holidays, closures, changed hours. The file you will edit most. Starts empty |
| `scripts/hours.ts` | The one formatter that turns days and times into German text ("Montag bis Freitag", "24.–26.12. geschlossen (Weihnachten)"). Pure functions, tested |
| `scripts/build.mjs` | Writes `dist/` from the data |
| `scripts/check.mjs` | Checks the data (every mistake gets a sentence that says what to change) and that `dist/` is current |
| `scripts/sync.mjs` | Copies `dist/` into an app |
| `dist/` | Generated and committed. Never edit by hand |
| `test/` | Tests of the formatter, the checks, the build and the sync |

## Changing something (from the repository root)

1. Edit a file in `data/`.
2. `make data` checks the data and runs the tests. Fix what it says.
3. `make data-sync` builds `dist/` and copies it into the apps.
4. Commit the data, `dist/` and the copies together. Each app's gate fails when its copy differs from `dist/`, so a forgotten step cannot go live unnoticed.

Without `make`: `cd business-data && npm run build && npm run check && npm test`, then `npm run sync`. Node 22.23.4 (`.nvmrc`).

## Regular opening hours (`data/stores.json`)

A store lists groups of days that share the same times. Days are `Mo Di Mi Do Fr Sa So`. A day that is in no group is closed, and the
pages say so by themselves ("Sonntag geschlossen"): you never type the closed days.

```json
"hours": [
  { "days": ["Mo", "Di", "Mi", "Do", "Fr"], "opens": "10:00", "closes": "18:00" },
  { "days": ["Sa"], "opens": "10:00", "closes": "14:00" }
]
```

Times are `HH:MM` with two digits, 24 hours. The phone number is written the way people read it (`0441 984 894 83`); `phoneTel` is the same
number for the phone's dial link: `+49`, then the number without the 0 and the spaces (`+4944198489483`). The check tells you the right value.

## Special opening hours (`data/special-hours.json`)

One entry per occasion. `stores` names the stores it applies to: `"oldenburg"`, `"osnabrueck"` or both. Dates are `YYYY-MM-DD`.
Copy one of these into the `special` list (entries are separated by a comma) and change it.

Closed on several days, both stores:

```json
{ "stores": ["oldenburg", "osnabrueck"], "from": "2026-12-24", "to": "2026-12-26", "closed": true, "note": "Weihnachten" }
```

Different hours on one day, one store:

```json
{ "stores": ["osnabrueck"], "date": "2026-12-31", "opens": "10:00", "closes": "13:00", "note": "Silvester" }
```

Closed on one day:

```json
{ "stores": ["oldenburg"], "date": "2027-05-14", "closed": true, "note": "Brückentag" }
```

The whole file then looks like this:

```json
{
  "special": [
    { "stores": ["oldenburg", "osnabrueck"], "from": "2026-12-24", "to": "2026-12-26", "closed": true, "note": "Weihnachten" },
    { "stores": ["osnabrueck"], "date": "2026-12-31", "opens": "10:00", "closes": "13:00", "note": "Silvester" }
  ]
}
```

Rules (the check enforces them): a single day is `date`, several days are `from` and `to`; either `"closed": true` or `opens` and `closes`;
`note` is short (60 characters at most) and shown to visitors; two entries of the same store may not overlap; a store id must exist; an
entry more than 18 months ahead is refused (usually a typo in the year). Old entries may stay in the file: nothing shows them.

What visitors see: entries from today up to 60 days ahead, under the opening hours on the store cards and booking pages and in the
footer, each with its dates ("24.–26.12. geschlossen (Weihnachten)"), and in the search engines' data. The website is a static site: it
learns the date when it is built, so an entry appears after the next build, and a small script hides it on the day after its last date even
when no new build ran. For a rebuild every night, the owner sets a Cloudflare Pages deploy hook with a daily trigger (`website/docs/LAUNCH.md`).

## The apps

| App | Copy | Written by |
| --- | --- | --- |
| website | `website/src/content/stores/*.json`, `website/src/lib/business.mjs` | `make data-sync` |
| shop | `backend/apps/storefront/src/lib/data/business.generated.ts` | `make data-sync` |
| backend | `backend/apps/backend/src/lib/business.generated.ts` | `make data-sync`; then `make sync-locations` for an existing database |

The website builds from its own copy and never reads a path outside `website/` (Cloudflare Pages builds from that folder). Its
Pages watch paths must include `business-data/**`, so a change here deploys the site (owner step, `website/docs/LAUNCH.md`).
The website's `business` check fails when its copy differs from `dist/`, and when the Impressum or the Datenschutz text lacks the
register number, the VAT ID or the managing director written here: the legal texts are the lawyer's and are never generated, so a
changed company fact must also be changed there by hand.

## Versioning

`version` in `package.json` and `CHANGELOG.md` (the check needs an entry for it); it is written into the header of every generated file.
Patch: a value change nobody sees. Minor: a new field or output. Major: a field renamed or removed, or a change the apps must follow.
