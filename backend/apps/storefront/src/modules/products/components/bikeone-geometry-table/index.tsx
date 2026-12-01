"use client"

import { BikeDetails, formatMeasure } from "@lib/util/bike-details"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@modules/common/components/ui"
import { isSizeOption } from "@modules/products/components/product-actions/option-title"
import { useProductOptionsContext } from "@modules/products/components/product-options-context"
import { SourceNote } from "@modules/products/components/bikeone-spec-table"
import { geometrySizes } from "@modules/products/components/bikeone-spec-table/sections"

const UNIT_WORDS: Record<string, string> = { mm: "mm", "°": "Grad" }

/**
 * Geometry table, sizes as columns (Canyon style). Scrolls sideways on its own on a
 * phone, with the row labels pinned; the selected size's column is highlighted like
 * a selected option button.
 */
const BikeOneGeometryTable = ({
  product,
  details,
}: {
  product: HttpTypes.StoreProduct
  details: BikeDetails | null
}) => {
  const { getOptionValueByTitle } = useProductOptionsContext()
  const sizes = geometrySizes(product, details)
  const geometry = details?.geometry
  if (!geometry || !sizes.length) return null

  const sizeTitle =
    (product.options ?? []).find((o) => isSizeOption(o.title))?.title ?? "Größe"
  const selected = getOptionValueByTitle(sizeTitle)
  const units = geometry.rows
    .map((r) => r.unit ?? "")
    .filter((u, i, all) => u && all.indexOf(u) === i)
  const rows = [
    ...(geometry.rider_height_cm
      ? [{ label: "Körpergröße (cm)", cells: sizes.map((s) => geometry.rider_height_cm?.[s] ?? "") }]
      : []),
    ...geometry.rows.map((r) => ({
      label: r.unit ? `${r.label} (${r.unit})` : r.label,
      cells: sizes.map((s) => (r.values[s] !== undefined ? formatMeasure(r.values[s]) : "")),
    })),
  ]
  const highlight = "bg-[color-mix(in_srgb,var(--bo-accent)_10%,var(--bo-surface))]"
  const rowHead =
    "sticky left-0 z-bo-raised bg-bo-bg py-2.5 pr-4 text-left align-top text-bo-2 font-semibold uppercase tracking-wide text-bo-ink-faint"

  return (
    <div className="flex flex-col gap-3">
      <div
        role="region"
        aria-label="Geometrietabelle"
        tabIndex={0}
        className="overflow-x-auto"
      >
        <table className="w-full border-collapse text-bo-base tabular-nums">
          <caption className="sr-only">
            Geometrie{units.length ? ` in ${units.map((u) => UNIT_WORDS[u] ?? u).join(" und ")}` : ""}
          </caption>
          <thead>
            <tr className="border-b border-bo-line">
              <th scope="col" className={rowHead}>
                Größe
              </th>
              {sizes.map((s) => (
                <th
                  key={s}
                  scope="col"
                  className={clx(
                    "min-w-16 px-3 py-2.5 text-center text-bo-ink",
                    s === selected ? `${highlight} font-bold` : "font-semibold"
                  )}
                >
                  {s}
                  {s === selected && <span className="sr-only"> (gewählt)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-bo-line last:border-b-0">
                <th scope="row" className={rowHead}>
                  {row.label}
                </th>
                {row.cells.map((cell, i) => (
                  <td
                    key={sizes[i]}
                    className={clx(
                      "whitespace-nowrap px-3 py-2.5 text-center text-bo-ink",
                      sizes[i] === selected && highlight
                    )}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {details && <SourceNote details={details} />}
    </div>
  )
}

export default BikeOneGeometryTable
