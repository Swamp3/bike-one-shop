/**
 * BikeOne's two physical stores, for the header's store picker, `/standorte`,
 * `/kontakt` and the footer. The facts and every German hours label come from
 * `business.generated.ts` (synced from business-data/ by `make data-sync`):
 * change a store there, never here.
 *
 * Swap for a real fetch once the `store-profile` module
 * (planning/5-Database_Schema/schema-design.md) and a public read route exist.
 */
import {
  closedLabel,
  regularHours,
  shortLines,
  specialLine,
  STORES as SOURCE,
  timeRange,
  upcomingSpecial,
  type Store,
} from "./business.generated"

export type BikeOneStore = Store & { address: string }

export const STORES: BikeOneStore[] = SOURCE.map((s) => ({
  ...s,
  address: `${s.street}, ${s.postalCode} ${s.city}`,
}))

/** Today in Berlin as YYYY-MM-DD, whatever the server's time zone: special hours switch at local midnight. */
export function berlinToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value
  return `${get("year")}-${get("month")}-${get("day")}`
}

/** The compact form of the footer and the picker, as on the website footer. */
export const hoursLine = (s: BikeOneStore) => shortLines(s.hours).join(", ")

/** The rows of a store card, as on the website: day label and times with "Uhr", then the closed days. */
export function hoursRows(s: BikeOneStore): { days: string; time: string }[] {
  const rows = regularHours(s.hours).map((h) => ({
    days: h.label,
    time: `${timeRange(h.opens, h.closes)} Uhr`,
  }))
  const closed = closedLabel(s.hours)
  return closed ? [...rows, { days: closed, time: "geschlossen" }] : rows
}

/** Special hours from today (Berlin) up to 60 days ahead, one line each ("24.–26.12. geschlossen (Weihnachten)"). */
export const specialLines = (s: BikeOneStore, today = berlinToday()) =>
  upcomingSpecial(s.special, today).map(specialLine)

/** localStorage key for the customer's preferred store — shared between the
 * header's store-picker and the store-locator page (`/standorte`) so both
 * read/write the exact same real, persisted preference. */
export const PREFERRED_STORE_STORAGE_KEY = "bikeone_preferred_store"
