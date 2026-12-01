import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import {
  BRANCHES,
  formatDateTime,
  type Artikel,
  type GrFaKombi,
  type Groesse,
  type MockState,
  type StockBranchRow,
  type StockColorSizeBranchRow,
  type StockQuantities,
} from "./state.ts"

export type CatalogVariant = {
  id: string
  sku: string | null
  title: string
  options: { option: string; value: string }[]
  price_eur: number | null
}

export type CatalogProduct = {
  id: string
  handle: string
  title: string
  description: string | null
  /** Brand (Medusa collection title); TriBike `Hersteller`. */
  brand?: string | null
  variants: CatalogVariant[]
}

export type Catalog = { note?: string; products: CatalogProduct[] }

export function loadCatalog(filePath: string): Catalog {
  return JSON.parse(readFileSync(filePath, "utf8")) as Catalog
}

function sha256(input: string): Buffer {
  return createHash("sha256").update(input).digest()
}

/**
 * Deterministic, lowercase GUID derived from a name (UUID v5-style layout on
 * a SHA-256 digest). Reseeding yields the same IDs, which matters because the
 * shop stores them.
 */
export function deterministicGuid(name: string): string {
  const bytes = sha256(`tricon-mock:${name}`).subarray(0, 16)
  bytes[6] = (bytes[6] & 0x0f) | 0x50
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.toString("hex")
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function ean13CheckDigit(first12: string): number {
  let sum = 0
  for (let i = 0; i < 12; i++) {
    sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3)
  }
  return (10 - (sum % 10)) % 10
}

/** Valid EAN-13 in the 20-29 "in-store" prefix range, derived from a key. */
export function deterministicEan(key: string): string {
  const digest = sha256(`ean:${key}`)
  let digits = ""
  for (let i = 0; digits.length < 10; i++) {
    digits += String(digest[i] % 10)
  }
  const first12 = `20${digits}`
  return `${first12}${ean13CheckDigit(first12)}`
}

/** mulberry32 seeded from a string, for deterministic stock numbers. */
function randomFor(key: string) {
  let state = sha256(`stock:${key}`).readUInt32LE(0)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seedQuantities(key: string, now: string): StockQuantities {
  const random = randomFor(key)
  const roll = random()
  let lagerbestand = 0
  let bestellt = 0
  if (roll < 0.15) {
    lagerbestand = 0
  } else if (roll < 0.25) {
    lagerbestand = 0
    bestellt = 1 + Math.floor(random() * 3)
  } else {
    lagerbestand = 1 + Math.floor(random() * 5)
    if (random() < 0.1) {
      bestellt = 1 + Math.floor(random() * 2)
    }
  }
  const reserviert = lagerbestand > 0 && random() < 0.15 ? 1 : 0
  return {
    Lagerbestand: lagerbestand,
    Reserviert: reserviert,
    Bestellt: bestellt,
    MengeVerfuegbarOverride: null,
    LastChange: now,
  }
}

const COLOR_OPTION = /farbe|colou?r/i
const SIZE_OPTION = /gr(ö|oe)(ss|ß)e|size|rahmen/i

/**
 * Test sizes per brand, used when the shop catalog has no size option yet.
 * Mock data only ("Testgrößen, keine Herstellerdaten"), never real frame sizes.
 */
export const TEST_SIZES: Record<string, string[]> = {
  "Cervélo": ["48", "51", "54", "56", "58"],
  Factor: ["49", "52", "54", "56", "58"],
  Pinarello: ["50", "53", "55", "57"],
  Specialized: ["49", "52", "54", "56", "58"],
  Trek: ["50", "52", "54", "56", "58"],
  Ridley: ["XS", "S", "M", "L"],
  Wilier: ["XS", "S", "M", "L", "XL"],
}
const DEFAULT_TEST_SIZES = ["S", "M", "L"]
const LETTER_SIZES = ["3XS", "2XS", "XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"]

function isDefaultOnly(variant: CatalogVariant) {
  return (
    variant.options.length === 0 ||
    variant.options.every((o) => /^default/i.test(o.value) || /^title$/i.test(o.option))
  )
}

export function round2(value: number) {
  return Math.round(value * 100) / 100
}

export function artikelNummerFor(handle: string) {
  return handle.toUpperCase().slice(0, 20)
}

/** Short, stable, uppercase code for a key (base 36 from SHA-256). */
function code(key: string, length: number) {
  return BigInt(`0x${sha256(key).subarray(0, 8).toString("hex")}`)
    .toString(36)
    .toUpperCase()
    .slice(0, length)
}

/** Letter sizes in wearing order, then numbers ascending, then the rest alphabetically. */
export function sizeSortKey(size: string): [number, number, string] {
  const letter = LETTER_SIZES.indexOf(size.toUpperCase())
  if (letter >= 0) return [0, letter, ""]
  const number = Number(size.replace(",", "."))
  if (Number.isFinite(number)) return [1, number, ""]
  return [2, 0, size]
}

function compareSizes(a: string, b: string) {
  const [ka, kb] = [sizeSortKey(a), sizeSortKey(b)]
  return ka[0] - kb[0] || ka[1] - kb[1] || ka[2].localeCompare(kb[2])
}

/**
 * One Artikel per product and value of the shop axes (Schaltung, ...: every option
 * that is neither colour nor size), Kombis = colour x size. Kombis carry no price in
 * TriBike, so prices per Schaltung need one Artikel each (plan pdp-sizes-geometry, A2).
 */
export function buildSeedState(catalog: Catalog, now: Date = new Date()): MockState {
  const nowStr = formatDateTime(now)
  const artikel: Artikel[] = []
  const grfaKombi: GrFaKombi[] = []
  const stockBranch: StockBranchRow[] = []
  const stockColorSizeBranch: StockColorSizeBranchRow[] = []
  const sizeLabels = new Set<string>()
  const seenNummern = new Set<string>()
  const seenSkus = new Set<string>()

  const claim = (seen: Set<string>, value: string, what: string) => {
    if (seen.has(value)) {
      throw new Error(`${what} collision: ${value}`)
    }
    seen.add(value)
  }

  for (const product of catalog.products) {
    const variants = product.variants
    if (variants.length === 0) {
      continue
    }
    const grfa = variants.length > 1 || variants.some((v) => !isDefaultOnly(v))
    const manufacturer = product.brand || (product.title.split(/\s+/)[0] ?? "")

    // Group the variants by their shop-axis values; each group is one Artikel.
    const groups = new Map<string, { axes: Record<string, string>; variants: CatalogVariant[] }>()
    for (const variant of variants) {
      const axes: Record<string, string> = Object.fromEntries(
        variant.options
          .filter((o) => grfa && !COLOR_OPTION.test(o.option) && !SIZE_OPTION.test(o.option))
          .map((o) => [o.option, o.value])
          .sort(([a], [b]) => a.localeCompare(b))
      )
      const key = JSON.stringify(axes)
      const group = groups.get(key) ?? { axes, variants: [] as CatalogVariant[] }
      group.variants.push(variant)
      groups.set(key, group)
    }

    for (const [key, group] of groups) {
      const axisValues = Object.values(group.axes)
      const hasAxes = axisValues.length > 0
      const artikelId = deterministicGuid(hasAxes ? `artikel:${product.handle}:${key}` : `artikel:${product.handle}`)
      const nummer = hasAxes
        ? `${product.handle.toUpperCase().slice(0, 15)}-${code(`${product.handle}:${key}`, 4)}`
        : artikelNummerFor(product.handle)
      claim(seenNummern, nummer, "ArtikelNummer")

      const prices = group.variants
        .map((v) => v.price_eur)
        .filter((p): p is number => typeof p === "number")
      const brutto = prices.length ? Math.min(...prices) : 0
      const singleSku = group.variants[0].sku ?? nummer
      const name = [product.title, ...axisValues].join(" ")
      const random = randomFor(`gewicht:${nummer}`)
      const description = `<p>[TriCon-Mock] Beschreibung für ${product.title}.</p><p>Testtext aus dem TriCon-Mock, keine Herstellerangabe.</p>`

      artikel.push({
        ArtikelID: artikelId,
        ArtikelNummer: nummer,
        ArtikelName: name,
        Matchcode: grfa ? nummer : singleSku,
        GrFa: grfa,
        I_VKbrutto: brutto,
        MehrwertSteuerSatz: "19",
        I_IstOnlineAktiv: true,
        LastChange: nowStr,
        CreateDate: nowStr,
        extra: {
          EAN: grfa ? "" : deterministicEan(singleSku),
          ArtikelBeschreibung: product.description ?? "",
          Kurzbeschreibung: name,
          QuantityUnitCode: "Stk",
          // Test weight in kg (mock only).
          Gewicht: grfa ? round2(7 + Math.floor(random() * 35) / 10) : 0,
          Hersteller: manufacturer,
          Warengruppe: grfa ? "Fahrräder" : "Teile",
          UVP: brutto,
          Veroeffentlichungsdatum: nowStr,
          MindestBestellmenge: 1,
          MaximalBestellmenge: 0,
          IStatus: true,
          I_Beschreibung: grfa ? description : product.description ?? "",
          I_TextBezeichnung1: name,
          Rahmennummerpflichtig: grfa,
          Modelljahr: String(now.getUTCFullYear()),
        },
        source: {
          productId: product.id,
          handle: product.handle,
          variantIds: group.variants.map((v) => v.id),
          axes: group.axes,
        },
      })

      if (!grfa) {
        for (const branch of BRANCHES) {
          stockBranch.push({
            StockBranchID: deterministicGuid(`stock-branch:${artikelId}:${branch}`),
            ArtikelID: artikelId,
            Filialname: branch,
            ...seedQuantities(`${singleSku}:${branch}`, nowStr),
          })
        }
        continue
      }

      // Colour x size: the shop's own sizes (and SKUs) when it has a size option, else the
      // brand's test sizes with generated SKUs.
      const valueOf = (v: CatalogVariant, pattern: RegExp) =>
        v.options.find((o) => pattern.test(o.option))?.value ?? ""
      const shopHasSizes = group.variants.some((v) => valueOf(v, SIZE_OPTION))
      const pairs = new Map<string, { color: string; size: string; variantId: string; sku: string | null }>()
      for (const variant of group.variants) {
        const color = valueOf(variant, COLOR_OPTION)
        const sizes = shopHasSizes
          ? [valueOf(variant, SIZE_OPTION)]
          : TEST_SIZES[manufacturer] ?? DEFAULT_TEST_SIZES
        for (const size of sizes) {
          const pairKey = `${color}\u0000${size}`
          if (!pairs.has(pairKey)) {
            pairs.set(pairKey, { color, size, variantId: variant.id, sku: shopHasSizes ? variant.sku : null })
          }
        }
      }

      for (const pair of pairs.values()) {
        const { color, size, variantId } = pair
        const sku = pair.sku || [nummer, color && code(`farbe:${color}`, 3), size].filter(Boolean).join("-")
        claim(seenSkus, sku, "Kombi Artikelnummer")
        if (size) sizeLabels.add(size)
        const kombiId = deterministicGuid(`kombi:${sku}`)
        const ean = deterministicEan(sku)
        grfaKombi.push({
          ArtikelGrFaKombiID: kombiId,
          Artikel: artikelId,
          Groesse: size ? deterministicGuid(`groesse:${size}`) : "",
          Farbe: color ? deterministicGuid(`farbe:${color}`) : "",
          Artikelnummer: sku,
          EAN: ean,
          Barcode: ean,
          FarbeBezeichnung: color,
          GroesseBezeichnung: size,
          CreateDate: nowStr,
          LastChange: nowStr,
          source: { variantId },
        })
        for (const branch of BRANCHES) {
          stockColorSizeBranch.push({
            StockColorSizeBranchID: deterministicGuid(`stock-csb:${kombiId}:${branch}`),
            ArtikelID: artikelId,
            ArtikelGrFaKombinationenID: kombiId,
            Filialname: branch,
            ...seedQuantities(`${sku}:${branch}`, nowStr),
          })
        }
      }
    }
  }

  const groessen: Groesse[] = [...sizeLabels].sort(compareSizes).map((size, i) => ({
    GroesseID: deterministicGuid(`groesse:${size}`),
    Bezeichnung: size,
    Positionsnummer: i + 1,
    CreateDate: nowStr,
    LastChange: nowStr,
  }))

  return {
    seededAt: nowStr,
    artikel,
    grfaKombi,
    groessen,
    stockBranch,
    stockColorSizeBranch,
    orders: [],
    requestLog: [],
    settings: { failNextN: 0, delayMs: 0 },
    nextRequestId: 1,
  }
}
