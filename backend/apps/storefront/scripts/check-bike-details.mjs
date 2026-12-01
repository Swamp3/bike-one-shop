// Self-check for src/lib/util/bike-details.ts: `node scripts/check-bike-details.mjs` (Node >= 22.18 strips the types).
import assert from "node:assert/strict"
import { formatDay, formatMeasure, parseBikeDetails, specItemValue } from "../src/lib/util/bike-details.ts"

const valid = {
  schema: 1,
  source: { label: "Herstellerangaben", retrieved: "2026-12-01" },
  geometry: { rider_height_cm: { 51: "163-172" }, rows: [{ label: "Stack", unit: "mm", values: { 51: 524, 54: 545 } }] },
  specs: [{ group: "Antrieb", items: [{ label: "Kurbel", value: "Force", by_size: { 51: "170 mm", 54: "172,5 mm" } }] }],
}
assert.ok(parseBikeDetails(valid))
assert.ok(parseBikeDetails({ ...valid, geometry: undefined, specs: undefined }))
// Anything off drops the whole block.
assert.equal(parseBikeDetails(null), null)
assert.equal(parseBikeDetails({ ...valid, schema: 2 }), null)
assert.equal(parseBikeDetails({ ...valid, source: { label: "x" } }), null)
assert.equal(parseBikeDetails({ ...valid, geometry: { rows: [{ label: "Stack", values: { 51: "524" } }] } }), null)
assert.equal(parseBikeDetails({ ...valid, geometry: { rows: [] } }), null)
assert.equal(parseBikeDetails({ ...valid, specs: [{ group: "A", items: [{ label: "x", value: 3 }] }] }), null)

const pick = (sel) => (title) => sel[title]
const order = ["48", "51", "54"]
const kurbel = valid.specs[0].items[0]
assert.equal(specItemValue(kurbel, pick({ Größe: "54" }), "Größe", order), "172,5 mm")
assert.equal(specItemValue(kurbel, pick({}), "Größe", order), "51: 170 mm · 54: 172,5 mm")
const force = { label: "Schaltwerk", value: "Force AXS", when: { Schaltung: "SRAM Force" } }
assert.equal(specItemValue(force, pick({ Schaltung: "SRAM Force" }), "Größe", order), "Force AXS")
assert.equal(specItemValue(force, pick({ Schaltung: "SRAM Red" }), "Größe", order), null)

assert.equal(formatDay("2026-12-01"), "01.12.2026")
assert.equal(formatMeasure(72.5), "72,5")
assert.equal(formatMeasure(1012), "1012")

console.log("bike-details: ok")
