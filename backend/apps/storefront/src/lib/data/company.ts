/**
 * Company details shown on the legal pages (AGB, Widerrufsbelehrung, Kontakt)
 * and the printed order. From `business.generated.ts` (business-data/, synced
 * by `make data-sync`); the backend's order e-mail reads the same source.
 */
import { COMPANY as SOURCE, STORES } from "./business.generated"

// There is no company phone (owner, 2026-11-30): where a text names the company
// with a phone, it is the number of the store at the company's seat (Oldenburg).
const seat = STORES.find(
  (s) => s.street === SOURCE.street && s.postalCode === SOURCE.postalCode
)
if (!seat) throw new Error("business-data: no store at the company's address, so no phone for the legal texts")

export const COMPANY = {
  name: SOURCE.legalName,
  street: SOURCE.street,
  city: `${SOURCE.postalCode} ${SOURCE.city}`,
  email: SOURCE.email,
  phone: seat.phone,
  phoneTel: seat.phoneTel,
} as const
