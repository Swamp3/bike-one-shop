import type { TridataArtikel, TridataGrFaKombi } from "../../../lib/tridata/types"
import { DetailsProduct, planProductDetails } from "../helpers/plan-details"

const artikel = (id: string, nummer: string, extra: Partial<TridataArtikel> = {}): TridataArtikel => ({
  ArtikelID: id,
  ArtikelNummer: nummer,
  ArtikelName: nummer,
  Matchcode: nummer,
  EAN: "",
  GrFa: true,
  I_VKbrutto: 0,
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
  ...extra,
})

const kombi = (artikelId: string, sku: string) =>
  ({ ArtikelGrFaKombiID: sku, Artikel: artikelId, Artikelnummer: sku }) as TridataGrFaKombi

const product = (extra: Partial<DetailsProduct> = {}): DetailsProduct => ({
  id: "prod_s5",
  handle: "cervelo-s5",
  description: null,
  metadata: { tridata_artikel: { "S5-FORCE": { Schaltung: "SRAM Force" }, "S5-RED": { Schaltung: "SRAM Red" } } },
  variants: [
    { id: "v1", sku: "F-48", weight: null },
    { id: "v2", sku: "R-48", weight: null },
    { id: "v3", sku: null, weight: null },
  ],
  ...extra,
})

const items = [
  artikel("a-f", "S5-FORCE", { I_Beschreibung: "<p>Aero.</p><p>Schnell.</p>", Gewicht: 7.35, Hersteller: "Cervélo", Modelljahr: "2026" }),
  artikel("a-r", "S5-RED", { ArtikelBeschreibung: "Anderer Text", Gewicht: 7.1, Kurzbeschreibung: "S5 Red" }),
]
const kombis = [kombi("a-f", "F-48"), kombi("a-r", "R-48")]

describe("planProductDetails", () => {
  it("plans description, weights in grams and the tridata info, and reports differing texts", () => {
    expect(planProductDetails([product()], items, kombis)).toEqual([
      {
        product_id: "prod_s5",
        handle: "cervelo-s5",
        description: "Aero.\n\nSchnell.",
        descriptionDiffers: ["S5-RED"],
        tridata: { hersteller: "Cervélo", modelljahr: "2026", kurzbeschreibung: "S5 Red" },
        weights: [
          { id: "v1", weight: 7350 },
          { id: "v2", weight: 7100 },
        ],
      },
    ])
  })

  it("changes nothing once written, and empty TriCon fields never clear shop data", () => {
    const synced = product({
      description: "Aero.\n\nSchnell.",
      metadata: {
        ...product().metadata,
        tridata: { modelljahr: "2026", kurzbeschreibung: "S5 Red", hersteller: "Cervélo" },
      },
      variants: [
        { id: "v1", sku: "F-48", weight: 7350 },
        { id: "v2", sku: "R-48", weight: 7100 },
      ],
    })
    const plans = planProductDetails([synced], items, kombis)
    expect(plans).toEqual([expect.objectContaining({ weights: [], descriptionDiffers: ["S5-RED"] })])
    expect(plans[0].description).toBeUndefined()
    expect(plans[0].tridata).toBeUndefined()

    const empty = [artikel("a-f", "S5-FORCE"), artikel("a-r", "S5-RED")]
    expect(planProductDetails([product({ description: "Shop-Text" })], empty, kombis)).toEqual([])
  })

  it("skips products without a valid mapping and Artikel claimed twice", () => {
    const other = product({ id: "prod_x", handle: "other" })
    expect(planProductDetails([product(), other], items, kombis)).toEqual([])
    expect(planProductDetails([product({ metadata: { tridata_artikel: "nope" } })], items, kombis)).toEqual([])
  })
})
