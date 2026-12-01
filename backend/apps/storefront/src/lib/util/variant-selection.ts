export type SelectionVariant = {
  options?: { option_id?: string | null; value: string }[] | null
  manage_inventory?: boolean | null
  allow_backorder?: boolean | null
  inventory_quantity?: number | null
}

export type SelectionOption = { id: string; values?: { value: string }[] | null }

/**
 * A variant matches a selection when it has a value for every option (variants left
 * without a size by the catalog sync are not choosable) and agrees with every
 * *selected* option; options not selected yet count as "any".
 */
export function matchesSelection(
  variant: SelectionVariant,
  options: { id: string }[],
  selection: Record<string, string | undefined>
): boolean {
  return options.every((o) => {
    const value = variant.options?.find((vo) => vo.option_id === o.id)?.value
    return value !== undefined && (selection[o.id] === undefined || selection[o.id] === value)
  })
}

export const isSoldOut = (v: SelectionVariant) =>
  !!v.manage_inventory && !v.allow_backorder && (v.inventory_quantity ?? 0) <= 0

export type ValueAvailability = "unavailable" | "soldout"

/**
 * Per option and value, under the other current selections: "unavailable" when no
 * variant exists, "soldout" when every matching variant is sold out; available values
 * are left out. Self-check: `node scripts/check-variant-selection.mjs`.
 */
export function optionAvailability(
  variants: SelectionVariant[],
  options: SelectionOption[],
  current: Record<string, string | undefined>
): Record<string, Record<string, ValueAvailability>> {
  const result: Record<string, Record<string, ValueAvailability>> = {}
  for (const option of options) {
    for (const { value } of option.values ?? []) {
      const matches = variants.filter((v) =>
        matchesSelection(v, options, { ...current, [option.id]: value })
      )
      const state = !matches.length ? "unavailable" : matches.every(isSoldOut) ? "soldout" : undefined
      if (state) (result[option.id] ??= {})[value] = state
    }
  }
  return result
}

type SurchargeVariant = SelectionVariant & {
  calculated_price?: { calculated_amount?: number | null } | null
}

type SurchargeOption = { id: string; values?: { value: string }[] | null }

/**
 * Surcharge per option value, from real variant prices: the price of the variant
 * with that value and the other current selections, minus the cheapest value of
 * the same option under the same selections. Options not selected yet (the size
 * before the shopper picks one) count as "any": the cheapest matching variant.
 * Only differences above 0 are returned; a value without a matching priced
 * variant gets none.
 * Self-check: `node scripts/check-variant-selection.mjs`.
 */
export function optionSurcharges(
  variants: SurchargeVariant[],
  options: SurchargeOption[],
  current: Record<string, string | undefined>
): Record<string, Record<string, number>> {
  const priceOf = (selection: Record<string, string | undefined>) => {
    const prices = variants
      .filter((variant) => matchesSelection(variant, options, selection))
      .map((variant) => variant.calculated_price?.calculated_amount)
      .filter((p): p is number => p != null)
    return prices.length ? Math.min(...prices) : undefined
  }

  const result: Record<string, Record<string, number>> = {}
  for (const option of options) {
    const prices = (option.values ?? [])
      .map(({ value }) => ({ value, price: priceOf({ ...current, [option.id]: value }) }))
      .filter((p): p is { value: string; price: number } => p.price != null)
    if (!prices.length) continue
    const cheapest = Math.min(...prices.map((p) => p.price))
    const surcharges: Record<string, number> = {}
    for (const { value, price } of prices) {
      if (price > cheapest) surcharges[value] = price - cheapest
    }
    if (Object.keys(surcharges).length) result[option.id] = surcharges
  }
  return result
}
