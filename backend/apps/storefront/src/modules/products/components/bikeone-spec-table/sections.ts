import { BikeDetails } from "@lib/util/bike-details"
import { HttpTypes } from "@medusajs/types"
import {
  isSizeOption,
  sortValues,
} from "@modules/products/components/product-actions/option-title"

// Server-safe helpers: the template uses them to decide which sections (and anchor links) exist.

export type Row = { label: string; value: string }

/** Rows of the "Ausstattung" overview: only fields that exist (nothing invented, no "–"). */
export function overviewRows(
  product: HttpTypes.StoreProduct,
  weight?: string
): Row[] {
  const rows: Row[] = []
  const tridata = product.metadata?.tridata as { modelljahr?: unknown } | undefined
  const sizes = sortValues(
    (product.options ?? []).find((o) => isSizeOption(o.title))?.values ?? []
  ).map((v) => v.value)
  if (product.collection?.title) rows.push({ label: "Marke", value: product.collection.title })
  if (typeof tridata?.modelljahr === "string" && tridata.modelljahr.trim()) {
    rows.push({ label: "Modelljahr", value: tridata.modelljahr.trim() })
  }
  if (product.material) rows.push({ label: "Material", value: product.material })
  if (weight) rows.push({ label: "Gewicht", value: weight })
  if (sizes.length) rows.push({ label: "Rahmengrößen", value: sizes.join(" / ") })
  return rows
}

/** Sizes with geometry data, in the order of the product's size option. */
export function geometrySizes(
  product: HttpTypes.StoreProduct,
  details: BikeDetails | null
): string[] {
  const geometry = details?.geometry
  if (!geometry) return []
  const withData = [
    ...Object.keys(geometry.rider_height_cm ?? {}),
    ...geometry.rows.flatMap((r) => Object.keys(r.values)),
  ]
  return sortValues(
    (product.options ?? []).find((o) => isSizeOption(o.title))?.values ?? []
  )
    .map((v) => v.value)
    .filter((s) => withData.includes(s))
}
