/**
 * `product.metadata.details` (geometry and grouped equipment from manufacturer data,
 * written by the backend's `import-bike-details` script, which validates it with zod).
 * The page checks the shape again before rendering: anything unexpected drops the
 * whole block rather than showing half of it. Self-check: `node scripts/check-bike-details.mjs`.
 */
export type BikeSpecItem = {
  label: string
  value: string
  when?: Record<string, string>
  by_size?: Record<string, string>
}

export type BikeDetails = {
  source: { label: string; retrieved: string; example?: boolean }
  geometry?: {
    rider_height_cm?: Record<string, string>
    rows: { label: string; unit?: string; values: Record<string, number> }[]
  }
  specs?: { group: string; items: BikeSpecItem[] }[]
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === "string" && v.trim() !== ""
const isMapOf = (v: unknown, check: (x: unknown) => boolean) =>
  isObject(v) && Object.values(v).every(check)
const isNumber = (v: unknown) => typeof v === "number" && Number.isFinite(v)

export function parseBikeDetails(value: unknown): BikeDetails | null {
  if (!isObject(value) || value.schema !== 1) return null
  const { source, geometry, specs } = value
  if (!isObject(source) || !isText(source.label) || !isText(source.retrieved)) return null
  if (geometry !== undefined) {
    if (!isObject(geometry) || !Array.isArray(geometry.rows) || !geometry.rows.length) return null
    if (geometry.rider_height_cm !== undefined && !isMapOf(geometry.rider_height_cm, isText)) return null
    const rowsOk = geometry.rows.every(
      (r) =>
        isObject(r) &&
        isText(r.label) &&
        (r.unit === undefined || typeof r.unit === "string") &&
        isMapOf(r.values, isNumber)
    )
    if (!rowsOk) return null
  }
  if (specs !== undefined) {
    const ok =
      Array.isArray(specs) &&
      specs.every(
        (g) =>
          isObject(g) &&
          isText(g.group) &&
          Array.isArray(g.items) &&
          g.items.every(
            (i) =>
              isObject(i) &&
              isText(i.label) &&
              isText(i.value) &&
              (i.when === undefined || isMapOf(i.when, isText)) &&
              (i.by_size === undefined || isMapOf(i.by_size, isText))
          )
      )
    if (!ok) return null
  }
  return value as unknown as BikeDetails
}

/** "2026-12-01" -> "01.12.2026" (no time zone shift: the date is a plain day). */
export const formatDay = (day: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : day
}

/** de-DE number without grouping ("72,5", "1012"). */
export const formatMeasure = (n: number) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 1, useGrouping: false })

/**
 * The text of a spec item under the current selection: null when its `when` does not
 * match; `by_size` gives the selected size's value, or all of them when no size is chosen.
 */
export function specItemValue(
  item: BikeSpecItem,
  selected: (title: string) => string | undefined,
  sizeTitle: string,
  sizeOrder: string[]
): string | null {
  for (const [title, value] of Object.entries(item.when ?? {})) {
    if (selected(title) !== value) return null
  }
  if (!item.by_size) return item.value
  const size = selected(sizeTitle)
  if (size && item.by_size[size]) return item.by_size[size]
  const sizes = Object.keys(item.by_size).sort((a, b) => sizeOrder.indexOf(a) - sizeOrder.indexOf(b))
  return sizes.map((s) => `${s}: ${item.by_size![s]}`).join(" · ")
}

/** "ca. 7,4 kg" for one weight (grams), "ab ca. 7,1 kg" when several differ; undefined without data. */
export function weightText(grams: (number | null | undefined)[]): string | undefined {
  const weights = grams.filter((w): w is number => !!w && w > 0)
  if (!weights.length) return undefined
  const min = Math.min(...weights)
  const kg = (min / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })
  return `${Math.max(...weights) > min ? "ab " : ""}ca. ${kg} kg`
}
