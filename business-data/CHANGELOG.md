# Changelog

Versioning: patch = a value change nobody sees, minor = a new field or output, major = a field renamed or removed, or a change the apps must follow.

## 1.0.0 (2026-11-30)

- First release: `data/company.json` (company, register, VAT ID, the website and shop origins for dev and production), `data/stores.json` (address, phone, e-mail, coordinates, booking page, regular hours), `data/special-hours.json` (holidays, closures, changed hours; empty).
- `scripts/hours.ts`: the one formatter of German hours labels (regular and special hours, closed days derived from the days no group lists, date ranges such as "24.–26.12.").
- `dist/website/` (the store files of the website's content collection and `business.mjs`), `dist/storefront/business.generated.ts` and `dist/backend/business.generated.ts` (typed). Only the website copies are synced so far; the shop and the backend join `scripts/sync.mjs` when they import their file.
- Oldenburg is `Rheinstraße 16`, Osnabrück `Lengericher Landstraße 30` (owner decision, 2026-11-30). Osnabrück's closed days are now derived: Monday and Sunday (the website used to say only Sunday).
