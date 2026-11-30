import fs from "fs"
import path from "path"

import { STORES } from "../business.generated"
import { stockLocationChanges, stockLocationInput, type CurrentStockLocation } from "../store-locations"

const [oldenburg, osnabrueck] = STORES
const current = (): CurrentStockLocation[] =>
  STORES.map((s, i) => {
    const want = stockLocationInput(s)
    return { id: `sloc_${i}`, name: want.name, address: { ...want.address }, metadata: { ...want.metadata } }
  })

describe("stockLocationChanges", () => {
  it("changes nothing when the database matches the store data", () => {
    expect(stockLocationChanges(current())).toEqual({ updates: [], missing: [] })
  })

  it("updates the old street spelling, phone and e-mail, keeps other metadata", () => {
    const db = current()
    const oldSpelling = oldenburg.street.replace("straße", "str.")
    db[0].address = { ...db[0].address, address_1: oldSpelling, phone: null }
    db[0].metadata = { email: "old@example.com", tricon: "x" }
    const { updates } = stockLocationChanges(db)
    expect(updates).toHaveLength(1)
    expect(updates[0].id).toBe("sloc_0")
    expect(updates[0].changes).toEqual([
      `address_1: ${oldSpelling} -> ${oldenburg.street}`,
      `phone: (empty) -> ${oldenburg.phone}`,
      `metadata.email: old@example.com -> ${oldenburg.email}`,
    ])
    expect(updates[0].update.address.address_1).toBe(oldenburg.street)
    expect(updates[0].update.metadata).toEqual({ email: oldenburg.email, tricon: "x" })
  })

  it("reports a store without a location and never touches other locations", () => {
    const db = [current()[0], { id: "sloc_x", name: "Lager Nord", address: null, metadata: null }]
    expect(stockLocationChanges(db)).toEqual({ updates: [], missing: [`BikeOne ${osnabrueck.name}`] })
  })
})

// Store facts come from business.generated.ts (business-data/), never as literals.
describe("store facts in src/", () => {
  it("are written nowhere but the generated module", () => {
    const facts = STORES.flatMap((s) => [
      new RegExp(s.phone.replace(/\D/g, "").replace(/^0/, "").split("").join("[\\s/-]*")),
      new RegExp(`${s.email.replace(/\./g, "\\.")}\\b`, "i"),
      new RegExp(s.street.split(" ")[0].replace(/stra(?:ß|ss)e$/i, "str"), "i"),
    ])
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
      )
    const src = path.resolve(__dirname, "../..")
    const offenders = walk(src)
      .filter((f) => /\.(ts|tsx|js|json)$/.test(f) && !f.endsWith("business.generated.ts"))
      .filter((f) => facts.some((re) => re.test(fs.readFileSync(f, "utf8"))))
      .map((f) => path.relative(src, f))
    expect(offenders).toEqual([])
  })
})
