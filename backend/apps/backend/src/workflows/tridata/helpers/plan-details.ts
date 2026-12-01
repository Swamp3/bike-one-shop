import { stripHtml } from "../../../lib/text/strip-html"
import type { TridataArtikel, TridataGrFaKombi } from "../../../lib/tridata/types"
import { parseArtikelMapping } from "./plan-variants"

/**
 * Catalog sync, product texts and weights (plan `.working-files/pdp-sizes-geometry`, A3):
 * - `description` from `I_Beschreibung`, else `ArtikelBeschreibung`, of the first mapped
 *   Artikel with text (HTML removed). An empty text never clears the shop's text.
 * - `variant.weight` in grams from `Artikel.Gewicht` (assumed kg) of the variant's Artikel.
 * - `metadata.tridata` = `{ hersteller, modelljahr, kurzbeschreibung }`, non-empty fields only.
 */

export type DetailsProduct = {
  id: string
  handle: string
  description: string | null
  metadata: Record<string, unknown> | null
  variants: { id: string; sku: string | null; weight: number | null }[]
}

export type TridataProductInfo = {
  hersteller?: string
  modelljahr?: string
  kurzbeschreibung?: string
}

export type DetailsPlan = {
  product_id: string
  handle: string
  description?: string
  /** Mapped Artikel whose text differs from the one used. */
  descriptionDiffers: string[]
  tridata?: TridataProductInfo
  weights: { id: string; weight: number }[]
}

const sameInfo = (a: unknown, b: TridataProductInfo) =>
  JSON.stringify(
    Object.entries((a ?? {}) as Record<string, unknown>).sort(([x], [y]) => x.localeCompare(y))
  ) === JSON.stringify(Object.entries(b).sort(([x], [y]) => x.localeCompare(y)))

export function planProductDetails(
  products: DetailsProduct[],
  artikel: TridataArtikel[],
  kombis: TridataGrFaKombi[]
): DetailsPlan[] {
  const byNummer = new Map(artikel.map((a) => [a.ArtikelNummer.trim(), a]))
  const byId = new Map(artikel.map((a) => [a.ArtikelID, a]))
  const artikelBySku = new Map(
    kombis
      .filter((k) => k.Artikelnummer.trim())
      .map((k) => [k.Artikelnummer.trim(), byId.get(k.Artikel)])
  )

  // ArtikelNummern mapped to more than one product are ignored, as in the variant sync.
  const mappings = products.map((p) => ({ product: p, parsed: parseArtikelMapping(p.metadata?.tridata_artikel) }))
  const seen = new Set<string>()
  const conflicts = new Set<string>()
  for (const { parsed } of mappings) {
    if (!parsed.ok) continue
    for (const n of Object.keys(parsed.mapping)) {
      if (seen.has(n)) conflicts.add(n)
      seen.add(n)
    }
  }

  const plans: DetailsPlan[] = []
  for (const { product, parsed } of mappings) {
    if (!parsed.ok) continue
    const items = Object.keys(parsed.mapping)
      .sort()
      .filter((n) => !conflicts.has(n))
      .map((n) => byNummer.get(n))
      .filter((a): a is TridataArtikel => !!a)
    if (!items.length) continue

    const plan: DetailsPlan = {
      product_id: product.id,
      handle: product.handle,
      descriptionDiffers: [],
      weights: [],
    }

    const texts = items.map((a) => ({
      nummer: a.ArtikelNummer,
      text: stripHtml(a.I_Beschreibung) || stripHtml(a.ArtikelBeschreibung),
    }))
    const chosen = texts.find((t) => t.text)
    if (chosen) {
      plan.descriptionDiffers = texts.filter((t) => t.text && t.text !== chosen.text).map((t) => t.nummer)
      if (chosen.text !== (product.description ?? "")) plan.description = chosen.text
    }

    const first = (pick: (a: TridataArtikel) => string) =>
      items.map((a) => pick(a).trim()).find(Boolean)
    const info: TridataProductInfo = {}
    const hersteller = first((a) => a.Hersteller)
    const modelljahr = first((a) => a.Modelljahr)
    const kurz = first((a) => stripHtml(a.Kurzbeschreibung))
    if (hersteller) info.hersteller = hersteller
    if (modelljahr) info.modelljahr = modelljahr
    if (kurz) info.kurzbeschreibung = kurz
    if (Object.keys(info).length && !sameInfo(product.metadata?.tridata, info)) plan.tridata = info

    for (const variant of product.variants) {
      const item = variant.sku ? artikelBySku.get(variant.sku.trim()) : undefined
      if (!item || !items.includes(item) || !(item.Gewicht > 0)) continue
      const grams = Math.round(item.Gewicht * 1000)
      if (variant.weight !== grams) plan.weights.push({ id: variant.id, weight: grams })
    }

    if (plan.description !== undefined || plan.tridata || plan.weights.length || plan.descriptionDiffers.length) {
      plans.push(plan)
    }
  }
  return plans
}
