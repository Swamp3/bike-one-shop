"use client"

import {
  BikeDetails,
  formatDay,
  specItemValue,
  weightText,
} from "@lib/util/bike-details"
import { HttpTypes } from "@medusajs/types"
import {
  isSizeOption,
  sortValues,
} from "@modules/products/components/product-actions/option-title"
import { useProductOptionsContext } from "@modules/products/components/product-options-context"

import { overviewRows, Row } from "./sections"

const SpecRows = ({ rows }: { rows: Row[] }) => (
  <table className="w-full max-w-[46rem] border-collapse text-bo-base">
    <tbody>
      {rows.map((row, i) => (
        <tr key={`${row.label}-${i}`} className="border-b border-bo-line last:border-b-0">
          <th
            scope="row"
            className="w-[42%] py-2.5 pr-3 text-left align-top tabular-nums text-bo-2 font-semibold uppercase tracking-wide text-bo-ink-faint"
          >
            {row.label}
          </th>
          <td className="py-2.5 tabular-nums text-bo-ink">{row.value}</td>
        </tr>
      ))}
    </tbody>
  </table>
)

/**
 * "Ausstattung": overview (brand, model year, material, weight, sizes), then the
 * manufacturer's equipment groups from `metadata.details` with the source below.
 * Client component: entries with `when` follow the selected Schaltung, `by_size`
 * the selected size, the weight the selected variant.
 */
const BikeOneSpecTable = ({
  product,
  details,
}: {
  product: HttpTypes.StoreProduct
  details: BikeDetails | null
}) => {
  const { getOptionValueByTitle, matchingVariants, selectedVariant } =
    useProductOptionsContext()
  const sizeTitle =
    (product.options ?? []).find((o) => isSizeOption(o.title))?.title ?? "Größe"
  const sizeOrder = sortValues(
    (product.options ?? []).find((o) => isSizeOption(o.title))?.values ?? []
  ).map((v) => v.value)

  const overview = overviewRows(
    product,
    weightText((selectedVariant ? [selectedVariant] : matchingVariants).map((v) => v.weight))
  )
  const groups = (details?.specs ?? [])
    .map((group) => ({
      group: group.group,
      rows: group.items
        .map((item) => ({
          label: item.label,
          value: specItemValue(item, getOptionValueByTitle, sizeTitle, sizeOrder),
        }))
        .filter((r): r is Row => r.value !== null),
    }))
    .filter((g) => g.rows.length)

  if (!overview.length && !groups.length) return null

  return (
    <div className="flex flex-col gap-6">
      {overview.length > 0 && <SpecRows rows={overview} />}
      {groups.map((g) => (
        <div key={g.group}>
          <h3 className="m-0 mb-2">{g.group}</h3>
          <SpecRows rows={g.rows} />
        </div>
      ))}
      {groups.length > 0 && details && <SourceNote details={details} />}
    </div>
  )
}

/** Where the manufacturer data comes from; example data says so instead. */
export const SourceNote = ({ details }: { details: BikeDetails }) => (
  <p className="m-0 text-bo-1 text-bo-ink-muted" data-testid="details-source">
    {details.source.example
      ? "Beispieldaten (Entwicklung)"
      : `${details.source.label}, Stand ${formatDay(details.source.retrieved)}`}
  </p>
)

export default BikeOneSpecTable
