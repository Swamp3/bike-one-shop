import { z } from "@medusajs/framework/zod"

/**
 * `product.metadata.details`: geometry and grouped equipment from manufacturer data
 * (TriCon has neither). Written by `scripts/import-bike-details.ts`, read by the
 * product page. Size keys are values of the product's `Größe` option.
 */
const text = z.string().trim().min(1).max(500)
const bySize = <T extends z.ZodTypeAny>(value: T) => z.record(z.string().trim().min(1).max(20), value)

export const BikeDetailsSchema = z
  .object({
    schema: z.literal(1),
    source: z
      .object({
        label: text,
        url: z.string().url().startsWith("https://").optional(),
        /** Date the data was taken from the source, YYYY-MM-DD. */
        retrieved: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        /** Example/fixture data: never imported without `allow-example`. */
        example: z.boolean().default(false),
      })
      .strict(),
    geometry: z
      .object({
        rider_height_cm: bySize(text).optional(),
        rows: z
          .array(
            z
              .object({
                label: text,
                unit: z.string().trim().max(10).optional(),
                values: bySize(z.number().finite()),
              })
              .strict()
          )
          .min(1),
      })
      .strict()
      .optional(),
    specs: z
      .array(
        z
          .object({
            group: text,
            items: z
              .array(
                z
                  .object({
                    label: text,
                    value: text,
                    /** Only shown while these option values are selected. */
                    when: z.record(text, text).optional(),
                    /** Value per size (crank length, stem, bar width). */
                    by_size: bySize(text).optional(),
                  })
                  .strict()
              )
              .min(1),
          })
          .strict()
      )
      .optional(),
  })
  .strict()

export type BikeDetails = z.infer<typeof BikeDetailsSchema>

/**
 * Checks a parsed file against the product it belongs to: every size key must be a
 * value of its `Größe` option, every `when` must name an existing option value.
 * Returns readable problems (empty = fine).
 */
export function checkDetailsAgainstProduct(
  details: BikeDetails,
  options: Record<string, string[]>
): string[] {
  const problems: string[] = []
  const sizes = new Set(options["Größe"] ?? [])
  const checkSizes = (where: string, keys: string[]) => {
    for (const key of keys) {
      if (!sizes.has(key)) problems.push(`${where}: Größe "${key}" gibt es am Produkt nicht`)
    }
  }
  if (details.geometry) {
    checkSizes("Körpergröße", Object.keys(details.geometry.rider_height_cm ?? {}))
    for (const row of details.geometry.rows) checkSizes(`Geometrie ${row.label}`, Object.keys(row.values))
  }
  for (const group of details.specs ?? []) {
    for (const item of group.items) {
      checkSizes(`${group.group} / ${item.label}`, Object.keys(item.by_size ?? {}))
      for (const [title, value] of Object.entries(item.when ?? {})) {
        if (!options[title]?.includes(value)) {
          problems.push(`${group.group} / ${item.label}: ${title} "${value}" gibt es am Produkt nicht`)
        }
      }
    }
  }
  return problems
}
