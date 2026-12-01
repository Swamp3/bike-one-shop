// Self-check for src/lib/util/variant-selection.ts: `node scripts/check-variant-selection.mjs` (Node >= 22.18 strips the types).
import assert from "node:assert/strict"
import { matchesSelection, optionAvailability, optionSurcharges } from "../src/lib/util/variant-selection.ts"

const options = [
  { id: "gear", values: [{ value: "GRX 610" }, { value: "GRX Di2" }, { value: "SRAM Rival" }] },
  { id: "color", values: [{ value: "Green" }, { value: "Grey" }] },
  { id: "wheels", values: [{ value: "Standard" }, { value: "Zipp" }] },
]
const price = { "GRX 610": 0, "GRX Di2": 1000, "SRAM Rival": 1000, Standard: 0, Zipp: 1000 }
const variants = []
for (const gear of ["GRX 610", "GRX Di2", "SRAM Rival"])
  for (const color of ["Green", "Grey"])
    for (const wheels of ["Standard", "Zipp"]) {
      // missing combination: no SRAM Rival with Zipp
      if (gear === "SRAM Rival" && wheels === "Zipp") continue
      variants.push({
        options: [
          { option_id: "gear", value: gear },
          { option_id: "color", value: color },
          { option_id: "wheels", value: wheels },
        ],
        calculated_price: { calculated_amount: 3500 + price[gear] + price[wheels] },
      })
    }

// The Wilier Adlar case: GRX 610, Green, Standard.
assert.deepEqual(optionSurcharges(variants, options, { gear: "GRX 610", color: "Green", wheels: "Standard" }), {
  gear: { "GRX Di2": 1000, "SRAM Rival": 1000 },
  wheels: { Zipp: 1000 },
})

// Zipp selected: the surcharge stays on Zipp (no sign flip); SRAM Rival has no Zipp variant, so no surcharge for it.
assert.deepEqual(optionSurcharges(variants, options, { gear: "GRX 610", color: "Green", wheels: "Zipp" }), {
  gear: { "GRX Di2": 1000 },
  wheels: { Zipp: 1000 },
})

// SRAM Rival selected: Zipp does not exist with it, so the wheels option shows nothing; colour never has a difference.
const rival = optionSurcharges(variants, options, { gear: "SRAM Rival", color: "Grey", wheels: "Standard" })
assert.equal(rival.color, undefined)
assert.equal(rival.wheels, undefined)
assert.deepEqual(rival.gear, { "GRX Di2": 1000, "SRAM Rival": 1000 })

// Unselected options count as "any" (cheapest match): the size case, here with colour and wheels open.
assert.deepEqual(optionSurcharges(variants, options, { gear: "GRX 610" }), {
  gear: { "GRX Di2": 1000, "SRAM Rival": 1000 },
  wheels: { Zipp: 1000 },
})
// No prices: nothing.
assert.deepEqual(optionSurcharges(variants.map((v) => ({ ...v, calculated_price: null })), options, { gear: "GRX 610", color: "Green", wheels: "Standard" }), {})

// matchesSelection: a variant without a value for an option (left without a size) never matches.
const sizeOptions = [{ id: "gear" }, { id: "size", values: [{ value: "S" }, { value: "M" }, { value: "L" }] }]
const sized = (gear, size, qty, extra = {}) => ({
  options: [{ option_id: "gear", value: gear }, ...(size ? [{ option_id: "size", value: size }] : [])],
  manage_inventory: true,
  inventory_quantity: qty,
  ...extra,
})
const orphan = sized("Force", null, 5)
assert.equal(matchesSelection(orphan, sizeOptions, { gear: "Force" }), false)
assert.equal(matchesSelection(sized("Force", "S", 1), sizeOptions, { gear: "Force" }), true)

// optionAvailability: M sold out, L missing for Force; backorder or unmanaged stock is never sold out.
const stock = [
  sized("Force", "S", 2),
  sized("Force", "M", 0),
  sized("Red", "S", 0),
  sized("Red", "M", 0, { allow_backorder: true }),
  sized("Red", "L", 0, { manage_inventory: false }),
  orphan,
]
const opts = [{ id: "gear", values: [{ value: "Force" }, { value: "Red" }] }, sizeOptions[1]]
assert.deepEqual(optionAvailability(stock, opts, { gear: "Force" }), { size: { M: "soldout", L: "unavailable" } })
assert.deepEqual(optionAvailability(stock, opts, { gear: "Red" }), { size: { S: "soldout" } })
// No size chosen: a Schaltung is sold out only when all its sizes are.
assert.deepEqual(optionAvailability(stock, opts, {}), {})
assert.deepEqual(optionAvailability(stock, opts, { size: "M" }), { gear: { Force: "soldout" } })

console.log("variant-selection: ok")
