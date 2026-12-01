import type {
  TridataArtikel,
  TridataGrFaKombi,
  TridataGroesse,
} from "../../../lib/tridata/types"

/**
 * Catalog sync, pure planning part (plan `.working-files/pdp-sizes-geometry`, A2):
 * one Medusa product = one model fed by several TriBike Artikel (one per Schaltung),
 * variant = Kombi (colour x size). The shop axes an Artikel stands for come from
 * `product.metadata.tridata_artikel` = `{ "<ArtikelNummer>": { "<option title>": "<value>" } }`.
 *
 * Existing variants are kept: a variant without a size takes over the Kombi with the
 * first size (its id, carts, prices and photos stay valid), the other sizes become new
 * variants with the same prices and photos. Nothing is deleted; variants without a
 * Kombi are reported as orphans.
 */

export const SIZE_OPTION_TITLE = "Größe"
export const COLOR_OPTION_TITLE = "Farbe"
/** Variant title order, as on the product page. Unknown titles go before the size. */
const TITLE_ORDER = ["Schaltung", COLOR_OPTION_TITLE, "Upgrade Laufräder"]

export type PlanPrice = {
  amount: number
  currency_code: string
  rules?: Record<string, string>
}

export type PlanOption = {
  id: string
  title: string
  values: { value: string }[]
}

export type PlanVariant = {
  id: string
  title: string
  sku: string | null
  ean: string | null
  barcode: string | null
  manage_inventory: boolean
  allow_backorder: boolean
  /** Option title -> value. */
  values: Record<string, string>
  prices: PlanPrice[]
  /** Images linked to this variant (real links, not Medusa's computed "general" images). */
  image_ids: string[]
}

export type PlanProduct = {
  id: string
  handle: string
  options: PlanOption[]
  variants: PlanVariant[]
  /** `metadata.tridata_artikel`, unvalidated (edited as JSON in the admin). */
  mapping: unknown
}

export type VariantWrite = {
  title: string
  sku: string
  ean: string | null
  barcode: string | null
  options: Record<string, string>
  manage_inventory: true
  allow_backorder: false
}

export type VariantUpdate = VariantWrite & { id: string; adopted: boolean }

export type VariantCreate = VariantWrite & {
  prices: PlanPrice[]
  image_ids: string[]
  /** Where prices and photos come from (sibling variant id), or "tridata" (I_VKbrutto). */
  copied_from: string
}

export type ProductPlan = {
  product_id: string
  handle: string
  /** New size option (values in TriCon order, rank = position). */
  newOptions: { title: string; values: string[]; ranks: Record<string, number> }[]
  /** Values missing on an existing option (new colour, new size). */
  addValues: { option_id: string; title: string; values: string[] }[]
  updates: VariantUpdate[]
  creates: VariantCreate[]
  unchanged: number
  orphans: { id: string; title: string }[]
  skippedKombis: { sku: string; reason: string }[]
  /** Artikel.I_VKbrutto vs. the shop price of the variant (no price is written). */
  priceDiffs: { sku: string; shop: number | null; tridata: number }[]
  /** Colour names TriCon uses that the product did not have yet. */
  newColorNames: string[]
}

export type CatalogPlan = {
  products: ProductPlan[]
  invalidMappings: { handle: string; reason: string }[]
  missingArtikel: { handle: string; artikelnummer: string }[]
  conflicts: { artikelnummer: string; handles: string[] }[]
  /** Online GrFa Artikel no product is mapped to. */
  unassignedArtikel: string[]
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** Validates `metadata.tridata_artikel`; returns the mapping or the reason it is unusable. */
export function parseArtikelMapping(
  value: unknown
): { ok: true; mapping: Record<string, Record<string, string>> } | { ok: false; reason: string } {
  if (!isPlainObject(value)) {
    return { ok: false, reason: "tridata_artikel is not an object" }
  }
  const mapping: Record<string, Record<string, string>> = {}
  for (const [rawKey, axes] of Object.entries(value)) {
    const key = rawKey.trim()
    if (!key) {
      return { ok: false, reason: "empty ArtikelNummer" }
    }
    if (!isPlainObject(axes)) {
      return { ok: false, reason: `${key}: value is not an object` }
    }
    const clean: Record<string, string> = {}
    for (const [title, v] of Object.entries(axes)) {
      if (typeof v !== "string" || !v.trim() || !title.trim()) {
        return { ok: false, reason: `${key}: ${title} is not a non-empty text` }
      }
      clean[title.trim()] = v.trim()
    }
    mapping[key] = clean
  }
  return { ok: true, mapping }
}

const keyOf = (values: Record<string, string>, without?: string) =>
  JSON.stringify(
    Object.keys(values)
      .filter((t) => t !== without)
      .sort()
      .map((t) => [t, values[t]])
  )

export function variantTitle(values: Record<string, string>): string {
  const rank = (title: string) => {
    if (title === SIZE_OPTION_TITLE) return 1000
    const i = TITLE_ORDER.indexOf(title)
    return i >= 0 ? i : 100
  }
  return Object.keys(values)
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((t) => values[t])
    .join(" / ")
}

const sameValues = (a: Record<string, string>, b: Record<string, string>) =>
  keyOf(a) === keyOf(b)

const eurPrice = (prices: PlanPrice[]) =>
  prices.find((p) => p.currency_code.toLowerCase() === "eur" && !p.rules)?.amount ??
  prices.find((p) => p.currency_code.toLowerCase() === "eur")?.amount ??
  null

export function planCatalog(
  products: PlanProduct[],
  artikel: TridataArtikel[],
  kombis: TridataGrFaKombi[],
  groessen: TridataGroesse[]
): CatalogPlan {
  const result: CatalogPlan = {
    products: [],
    invalidMappings: [],
    missingArtikel: [],
    conflicts: [],
    unassignedArtikel: [],
  }

  // Mappings, and ArtikelNummern claimed by more than one product.
  const mapped: { product: PlanProduct; mapping: Record<string, Record<string, string>> }[] = []
  const owners = new Map<string, string[]>()
  for (const product of products) {
    if (product.mapping === undefined || product.mapping === null) continue
    const parsed = parseArtikelMapping(product.mapping)
    if (!parsed.ok) {
      result.invalidMappings.push({ handle: product.handle, reason: parsed.reason })
      continue
    }
    mapped.push({ product, mapping: parsed.mapping })
    for (const nummer of Object.keys(parsed.mapping)) {
      owners.set(nummer, [...(owners.get(nummer) ?? []), product.handle])
    }
  }
  for (const [artikelnummer, handles] of owners) {
    if (handles.length > 1) result.conflicts.push({ artikelnummer, handles })
  }
  const conflicted = new Set(result.conflicts.map((c) => c.artikelnummer))

  const artikelByNummer = new Map(artikel.map((a) => [a.ArtikelNummer.trim(), a]))
  result.unassignedArtikel = artikel
    .filter((a) => a.GrFa && a.I_IstOnlineAktiv && !owners.has(a.ArtikelNummer.trim()))
    .map((a) => a.ArtikelNummer)

  // Size order: Positionsnummer, else order of first delivery.
  const positionById = new Map(groessen.map((g) => [g.GroesseID, g.Positionsnummer]))
  const positionByName = new Map(groessen.map((g) => [g.Bezeichnung, g.Positionsnummer]))
  const firstSeen = new Map<string, number>()
  kombis.forEach((k, i) => {
    const size = k.GroesseBezeichnung.trim()
    if (size && !firstSeen.has(size)) firstSeen.set(size, i)
  })
  const sizePosition = (kombi: TridataGrFaKombi) =>
    positionById.get(kombi.Groesse) ?? positionByName.get(kombi.GroesseBezeichnung.trim()) ?? null
  const compareSizes = (a: { size: string; position: number | null }, b: typeof a) =>
    (a.position ?? Number.POSITIVE_INFINITY) - (b.position ?? Number.POSITIVE_INFINITY) ||
    (firstSeen.get(a.size) ?? 0) - (firstSeen.get(b.size) ?? 0)

  for (const { product, mapping } of mapped) {
    const plan: ProductPlan = {
      product_id: product.id,
      handle: product.handle,
      newOptions: [],
      addValues: [],
      updates: [],
      creates: [],
      unchanged: 0,
      orphans: [],
      skippedKombis: [],
      priceDiffs: [],
      newColorNames: [],
    }
    const optionByTitle = new Map(product.options.map((o) => [o.title, o]))

    // The Kombis of this product's Artikel, with the option values they stand for.
    type Wanted = {
      kombi: TridataGrFaKombi
      artikel: TridataArtikel
      values: Record<string, string>
      size: string
      position: number | null
    }
    const wanted: Wanted[] = []
    for (const [nummer, axes] of Object.entries(mapping)) {
      if (conflicted.has(nummer)) continue
      const item = artikelByNummer.get(nummer)
      if (!item) {
        result.missingArtikel.push({ handle: product.handle, artikelnummer: nummer })
        continue
      }
      for (const kombi of kombis.filter((k) => k.Artikel === item.ArtikelID)) {
        const color = kombi.FarbeBezeichnung.trim()
        const size = kombi.GroesseBezeichnung.trim()
        wanted.push({
          kombi,
          artikel: item,
          values: {
            ...axes,
            ...(color ? { [COLOR_OPTION_TITLE]: color } : {}),
            ...(size ? { [SIZE_OPTION_TITLE]: size } : {}),
          },
          size,
          position: sizePosition(kombi),
        })
      }
    }

    // Every Kombi must name a value for every option of the product (plus the size,
    // once one Kombi has one); values of shop axes must already exist.
    const sized = wanted.some((w) => w.size)
    const required = new Set([...optionByTitle.keys(), ...(sized ? [SIZE_OPTION_TITLE] : [])])
    const seenSkus = new Set<string>()
    const valid = wanted.filter((w) => {
      const sku = w.kombi.Artikelnummer.trim()
      const skip = (reason: string) => {
        plan.skippedKombis.push({ sku: sku || w.kombi.ArtikelGrFaKombiID, reason })
        return false
      }
      if (!sku) return skip("Kombi ohne Artikelnummer")
      if (seenSkus.has(sku)) return skip("Artikelnummer doppelt")
      const missing = [...required].filter((t) => !w.values[t])
      if (missing.length) return skip(`ohne ${missing.join(", ")}`)
      const unknown = Object.keys(w.values).filter((t) => !required.has(t))
      if (unknown.length) return skip(`Option ${unknown.join(", ")} gibt es am Produkt nicht`)
      for (const [title, value] of Object.entries(w.values)) {
        if (title === COLOR_OPTION_TITLE || title === SIZE_OPTION_TITLE) continue
        if (!optionByTitle.get(title)?.values.some((v) => v.value === value)) {
          return skip(`${title} "${value}" gibt es am Produkt nicht`)
        }
      }
      seenSkus.add(sku)
      return true
    })

    // Options: new size option, missing colour/size values.
    const sizeOrder = [
      ...new Map(
        valid
          .filter((w) => w.size)
          .sort(compareSizes)
          .map((w) => [w.size, w])
      ).keys(),
    ]
    if (sized && !optionByTitle.has(SIZE_OPTION_TITLE) && sizeOrder.length) {
      plan.newOptions.push({
        title: SIZE_OPTION_TITLE,
        values: sizeOrder,
        ranks: Object.fromEntries(sizeOrder.map((s, i) => [s, i])),
      })
    }
    for (const title of [COLOR_OPTION_TITLE, SIZE_OPTION_TITLE]) {
      const option = optionByTitle.get(title)
      if (!option) continue
      const missing = [...new Set(valid.map((w) => w.values[title]).filter(Boolean))].filter(
        (value) => !option.values.some((v) => v.value === value)
      )
      if (missing.length) {
        // shortcut: values added later get no rank (sorted last on the PDP); set ranks in the admin if needed.
        plan.addValues.push({ option_id: option.id, title, values: missing })
        if (title === COLOR_OPTION_TITLE) plan.newColorNames.push(...missing)
      }
    }

    // Match Kombis to variants: by SKU, then by all values, then adopt a variant without a size.
    const claimed = new Set<string>()
    const target = new Map<Wanted, PlanVariant>()
    const unmatched: Wanted[] = []
    for (const w of valid) {
      const sku = w.kombi.Artikelnummer.trim()
      const variant =
        product.variants.find((v) => !claimed.has(v.id) && v.sku?.trim() === sku) ??
        product.variants.find((v) => !claimed.has(v.id) && sameValues(v.values, w.values))
      if (variant) {
        claimed.add(variant.id)
        target.set(w, variant)
      } else {
        unmatched.push(w)
      }
    }
    const adopted = new Set<string>()
    const byBase = new Map<string, Wanted[]>()
    for (const w of unmatched) {
      const key = keyOf(w.values, SIZE_OPTION_TITLE)
      byBase.set(key, [...(byBase.get(key) ?? []), w])
    }
    for (const [key, group] of byBase) {
      group.sort(compareSizes)
      const variant = product.variants.find(
        (v) => !claimed.has(v.id) && !v.values[SIZE_OPTION_TITLE] && keyOf(v.values) === key
      )
      if (variant) {
        claimed.add(variant.id)
        adopted.add(variant.id)
        target.set(group[0], variant)
      }
    }

    for (const w of valid) {
      const sku = w.kombi.Artikelnummer.trim()
      const write: VariantWrite = {
        title: variantTitle(w.values),
        sku,
        ean: w.kombi.EAN.trim() || null,
        barcode: w.kombi.Barcode.trim() || null,
        options: w.values,
        manage_inventory: true,
        allow_backorder: false,
      }
      const variant = target.get(w)
      if (variant) {
        const shop = eurPrice(variant.prices)
        if (w.artikel.I_VKbrutto > 0 && shop !== w.artikel.I_VKbrutto) {
          plan.priceDiffs.push({ sku, shop, tridata: w.artikel.I_VKbrutto })
        }
        const same =
          variant.title === write.title &&
          variant.sku === write.sku &&
          (variant.ean ?? null) === write.ean &&
          (variant.barcode ?? null) === write.barcode &&
          variant.manage_inventory &&
          !variant.allow_backorder &&
          sameValues(variant.values, write.options)
        if (same) plan.unchanged++
        else plan.updates.push({ ...write, id: variant.id, adopted: adopted.has(variant.id) })
        continue
      }
      // New variant: prices and photos of a sibling with the same values except the size
      // (preferably the one that took over a Kombi).
      const base = keyOf(w.values, SIZE_OPTION_TITLE)
      const siblings = product.variants.filter((v) => keyOf(v.values, SIZE_OPTION_TITLE) === base)
      const sibling = siblings.find((v) => claimed.has(v.id)) ?? siblings[0]
      if (sibling?.prices.length) {
        plan.creates.push({
          ...write,
          prices: sibling.prices,
          image_ids: sibling.image_ids,
          copied_from: sibling.id,
        })
      } else if (w.artikel.I_VKbrutto > 0) {
        plan.creates.push({
          ...write,
          prices: [{ amount: w.artikel.I_VKbrutto, currency_code: "eur" }],
          image_ids: [],
          copied_from: "tridata",
        })
      } else {
        plan.skippedKombis.push({ sku, reason: "kein Preis (keine Vorgänger-Variante, I_VKbrutto 0)" })
      }
    }

    plan.orphans = product.variants
      .filter((v) => !claimed.has(v.id))
      .map((v) => ({ id: v.id, title: v.title }))
    result.products.push(plan)
  }
  return result
}
