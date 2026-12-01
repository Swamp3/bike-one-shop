import type {
  TridataArtikel,
  TridataGrFaKombi,
  TridataGroesse,
} from "../../../lib/tridata/types"
import {
  parseArtikelMapping,
  planCatalog,
  PlanProduct,
  PlanVariant,
} from "../helpers/plan-variants"

const artikel = (id: string, nummer: string, price = 5999): TridataArtikel => ({
  ArtikelID: id,
  ArtikelNummer: nummer,
  ArtikelName: nummer,
  Matchcode: nummer,
  EAN: "",
  GrFa: true,
  I_VKbrutto: price,
  MehrwertSteuerSatz: "19",
  I_IstOnlineAktiv: true,
  LastChange: "",
  ArtikelBeschreibung: "",
  Kurzbeschreibung: "",
  I_Beschreibung: "",
  Gewicht: 0,
  Hersteller: "",
  Modelljahr: "",
  raw: {},
})

const kombi = (artikelId: string, sku: string, color: string, size: string): TridataGrFaKombi => ({
  ArtikelGrFaKombiID: `k-${sku}`,
  Artikel: artikelId,
  Groesse: size ? `g-${size}` : "",
  Farbe: "",
  Artikelnummer: sku,
  EAN: `ean-${sku}`,
  Barcode: `ean-${sku}`,
  FarbeBezeichnung: color,
  GroesseBezeichnung: size,
  LastChange: "",
  raw: {},
})

const groessen: TridataGroesse[] = [
  { GroesseID: "g-48", Bezeichnung: "48", Positionsnummer: 1, LastChange: "", raw: {} },
  { GroesseID: "g-51", Bezeichnung: "51", Positionsnummer: 2, LastChange: "", raw: {} },
  { GroesseID: "g-54", Bezeichnung: "54", Positionsnummer: 3, LastChange: "", raw: {} },
]

const variant = (id: string, values: Record<string, string>, extra: Partial<PlanVariant> = {}): PlanVariant => ({
  id,
  title: Object.values(values).join(" / "),
  sku: null,
  ean: null,
  barcode: null,
  manage_inventory: false,
  allow_backorder: false,
  values,
  prices: [{ amount: 5999, currency_code: "eur" }],
  image_ids: [`img-${id}`],
  ...extra,
})

const s5 = (variants: PlanVariant[], mapping: unknown = { "S5-FORCE": { Schaltung: "SRAM Force" } }): PlanProduct => ({
  id: "prod_s5",
  handle: "cervelo-s5",
  options: [
    { id: "opt_gear", title: "Schaltung", values: [{ value: "SRAM Force" }, { value: "Frameset" }] },
    { id: "opt_color", title: "Farbe", values: [{ value: "Five Black" }] },
  ],
  variants,
  mapping,
})

// Kombis deliberately out of size order: the first *size* takes over, not the first row.
const forceKombis = [
  kombi("a-force", "S5F-BLK-51", "Five Black", "51"),
  kombi("a-force", "S5F-BLK-48", "Five Black", "48"),
  kombi("a-force", "S5F-BLK-54", "Five Black", "54"),
]

describe("planCatalog", () => {
  it("lets the existing variant take the first size and creates the others with its prices and photos", () => {
    const plan = planCatalog(
      [s5([variant("v1", { Schaltung: "SRAM Force", Farbe: "Five Black" })])],
      [artikel("a-force", "S5-FORCE")],
      forceKombis,
      groessen
    ).products[0]

    expect(plan.newOptions).toEqual([
      { title: "Größe", values: ["48", "51", "54"], ranks: { 48: 0, 51: 1, 54: 2 } },
    ])
    expect(plan.updates).toEqual([
      expect.objectContaining({
        id: "v1",
        adopted: true,
        sku: "S5F-BLK-48",
        ean: "ean-S5F-BLK-48",
        title: "SRAM Force / Five Black / 48",
        options: { Schaltung: "SRAM Force", Farbe: "Five Black", Größe: "48" },
        manage_inventory: true,
      }),
    ])
    expect(plan.creates.map((c) => [c.sku, c.copied_from, c.image_ids, c.prices[0].amount])).toEqual([
      ["S5F-BLK-51", "v1", ["img-v1"], 5999],
      ["S5F-BLK-54", "v1", ["img-v1"], 5999],
    ])
    expect(plan.orphans).toEqual([])
    expect(plan.priceDiffs).toEqual([])
  })

  it("changes nothing on a second run", () => {
    const synced = (id: string, size: string) =>
      variant(
        id,
        { Schaltung: "SRAM Force", Farbe: "Five Black", Größe: size },
        {
          sku: `S5F-BLK-${size}`,
          ean: `ean-S5F-BLK-${size}`,
          barcode: `ean-S5F-BLK-${size}`,
          title: `SRAM Force / Five Black / ${size}`,
          manage_inventory: true,
        }
      )
    const product = s5([synced("v1", "48"), synced("v2", "51"), synced("v3", "54")])
    product.options.push({ id: "opt_size", title: "Größe", values: [{ value: "48" }, { value: "51" }, { value: "54" }] })
    const plan = planCatalog([product], [artikel("a-force", "S5-FORCE")], forceKombis, groessen).products[0]
    expect(plan).toMatchObject({ newOptions: [], addValues: [], updates: [], creates: [], unchanged: 3, orphans: [] })
  })

  it("reports an Artikel mapped to two products and links it to neither", () => {
    const other = { ...s5([variant("v9", { Schaltung: "SRAM Force", Farbe: "Five Black" })]), id: "prod_x", handle: "other" }
    const result = planCatalog(
      [s5([variant("v1", { Schaltung: "SRAM Force", Farbe: "Five Black" })]), other],
      [artikel("a-force", "S5-FORCE")],
      forceKombis,
      groessen
    )
    expect(result.conflicts).toEqual([{ artikelnummer: "S5-FORCE", handles: ["cervelo-s5", "other"] }])
    expect(result.products.every((p) => !p.updates.length && !p.creates.length && !p.newOptions.length)).toBe(true)
  })

  it("creates a new colour from I_VKbrutto without photos and reports the name", () => {
    const plan = planCatalog(
      [s5([variant("v1", { Schaltung: "SRAM Force", Farbe: "Five Black" })])],
      [artikel("a-force", "S5-FORCE", 6499)],
      [kombi("a-force", "S5F-BLU-48", "Reef Blue", "48")],
      groessen
    ).products[0]
    expect(plan.addValues).toEqual([{ option_id: "opt_color", title: "Farbe", values: ["Reef Blue"] }])
    expect(plan.newColorNames).toEqual(["Reef Blue"])
    expect(plan.creates).toEqual([
      expect.objectContaining({
        sku: "S5F-BLU-48",
        prices: [{ amount: 6499, currency_code: "eur" }],
        image_ids: [],
        copied_from: "tridata",
      }),
    ])
    // The black variant has no Kombi any more: kept, reported.
    expect(plan.orphans).toEqual([{ id: "v1", title: "SRAM Force / Five Black" }])
  })

  it("skips a Kombi without a size once other Kombis have sizes, and reports missing Artikel", () => {
    const result = planCatalog(
      [s5([variant("v1", { Schaltung: "SRAM Force", Farbe: "Five Black" })], {
        "S5-FORCE": { Schaltung: "SRAM Force" },
        "S5-GONE": { Schaltung: "Frameset" },
      })],
      [artikel("a-force", "S5-FORCE")],
      [kombi("a-force", "S5F-BLK-48", "Five Black", "48"), kombi("a-force", "S5F-BLK", "Five Black", "")],
      groessen
    )
    const plan = result.products[0]
    expect(plan.skippedKombis).toEqual([{ sku: "S5F-BLK", reason: "ohne Größe" }])
    expect(plan.updates.map((u) => u.sku)).toEqual(["S5F-BLK-48"])
    expect(result.missingArtikel).toEqual([{ handle: "cervelo-s5", artikelnummer: "S5-GONE" }])
  })

  it("reports a price difference and unassigned Artikel, skips unknown shop-axis values", () => {
    const result = planCatalog(
      [s5([variant("v1", { Schaltung: "SRAM Force", Farbe: "Five Black" })], {
        "S5-FORCE": { Schaltung: "SRAM Force" },
        "S5-RED": { Schaltung: "SRAM Red" },
      })],
      [artikel("a-force", "S5-FORCE", 6199), artikel("a-red", "S5-RED"), artikel("a-new", "S5-NEW")],
      [kombi("a-force", "S5F-BLK-48", "Five Black", "48"), kombi("a-red", "S5R-BLK-48", "Five Black", "48")],
      groessen
    )
    const plan = result.products[0]
    expect(plan.priceDiffs).toEqual([{ sku: "S5F-BLK-48", shop: 5999, tridata: 6199 }])
    expect(plan.skippedKombis).toEqual([{ sku: "S5R-BLK-48", reason: 'Schaltung "SRAM Red" gibt es am Produkt nicht' }])
    expect(result.unassignedArtikel).toEqual(["S5-NEW"])
  })
})

describe("parseArtikelMapping", () => {
  it("accepts axis maps and rejects anything else", () => {
    expect(parseArtikelMapping({ " S5 ": { Schaltung: " SRAM Force " }, X: {} })).toEqual({
      ok: true,
      mapping: { S5: { Schaltung: "SRAM Force" }, X: {} },
    })
    expect(parseArtikelMapping("S5")).toEqual({ ok: false, reason: "tridata_artikel is not an object" })
    expect(parseArtikelMapping({ S5: { Schaltung: 3 } })).toMatchObject({ ok: false })
    expect(parseArtikelMapping({ S5: ["x"] })).toMatchObject({ ok: false })
  })
})
