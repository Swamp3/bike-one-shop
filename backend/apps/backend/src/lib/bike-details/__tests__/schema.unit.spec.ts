import { readFileSync } from "node:fs"
import path from "node:path"
import { BikeDetailsSchema, checkDetailsAgainstProduct } from "../schema"

const valid = {
  schema: 1,
  source: { label: "Herstellerangaben X, Modelljahr 2026", url: "https://example.com/x", retrieved: "2026-12-01" },
  geometry: {
    rider_height_cm: { "51": "163-172" },
    rows: [{ label: "Stack", unit: "mm", values: { "51": 524, "54": 545 } }],
  },
  specs: [
    {
      group: "Antrieb",
      items: [
        { label: "Schaltwerk", value: "SRAM Force AXS", when: { Schaltung: "SRAM Force" } },
        { label: "Kurbel", value: "SRAM Force", by_size: { "51": "170 mm" } },
      ],
    },
  ],
}
const options = { Schaltung: ["SRAM Force"], Größe: ["51", "54"] }

describe("BikeDetailsSchema", () => {
  it("accepts a complete file and defaults example to false", () => {
    const parsed = BikeDetailsSchema.parse(valid)
    expect(parsed.source.example).toBe(false)
    expect(checkDetailsAgainstProduct(parsed, options)).toEqual([])
  })

  it("requires source label and date, finite numbers, https links and no extra keys", () => {
    expect(BikeDetailsSchema.safeParse({ ...valid, source: { retrieved: "2026-12-01" } }).success).toBe(false)
    expect(BikeDetailsSchema.safeParse({ ...valid, source: { label: "X" } }).success).toBe(false)
    expect(BikeDetailsSchema.safeParse({ ...valid, source: { ...valid.source, url: "javascript:alert(1)" } }).success).toBe(false)
    const nan = { ...valid, geometry: { rows: [{ label: "Stack", values: { "51": Number.NaN } }] } }
    expect(BikeDetailsSchema.safeParse(nan).success).toBe(false)
    expect(BikeDetailsSchema.safeParse({ ...valid, extra: 1 }).success).toBe(false)
  })

  it("reports size keys and option values the product does not have", () => {
    const parsed = BikeDetailsSchema.parse({
      ...valid,
      geometry: { rows: [{ label: "Stack", unit: "mm", values: { "52": 530 } }] },
      specs: [{ group: "Antrieb", items: [{ label: "Schaltwerk", value: "x", when: { Schaltung: "SRAM Red" } }] }],
    })
    expect(checkDetailsAgainstProduct(parsed, options)).toEqual([
      'Geometrie Stack: Größe "52" gibt es am Produkt nicht',
      'Antrieb / Schaltwerk: Schaltung "SRAM Red" gibt es am Produkt nicht',
    ])
  })

  it("keeps the shipped example file valid and marked as an example", () => {
    const file = path.resolve(__dirname, "../../../scripts/data/bike-details/cervelo-s5.json")
    const parsed = BikeDetailsSchema.parse(JSON.parse(readFileSync(file, "utf8")))
    expect(parsed.source.example).toBe(true)
  })
})
