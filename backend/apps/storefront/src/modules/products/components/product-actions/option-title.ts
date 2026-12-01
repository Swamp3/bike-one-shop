/**
 * The single source of truth for "is this the color option" — checked by
 * `option.title`, never by array position, since `product.options` array
 * order is not consistent between products (see PLAN.md Task 12 §4).
 */
export const isColorOption = (title: string | null | undefined) =>
  title === "Farbe"

export const isSizeOption = (title: string | null | undefined) =>
  title === "Größe"

/** Display order of options (as the Woo import and the catalog sync name them); the size always last, right above the cart button. */
const OPTION_ORDER = ["Schaltung", "Farbe", "Upgrade Laufräder"]

export function sortOptions<T extends { title?: string | null }>(options: T[]): T[] {
  const rank = (title: string | null | undefined) => {
    if (isSizeOption(title)) return 1000
    const i = OPTION_ORDER.indexOf(title ?? "")
    return i >= 0 ? i : 100
  }
  return [...options].sort((a, b) => rank(a.title) - rank(b.title))
}

/** Option values by `rank` (sizes from TriCon's Positionsnummer); values without one keep their order, last. */
export function sortValues<T extends { rank?: number | null }>(values: T[]): T[] {
  return [...values].sort(
    (a, b) => (a.rank ?? Number.POSITIVE_INFINITY) - (b.rank ?? Number.POSITIVE_INFINITY)
  )
}
