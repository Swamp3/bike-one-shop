import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  batchVariantImagesWorkflow,
  createAndLinkProductOptionsToProductWorkflow,
  createProductVariantsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import { scrubError } from "../../../lib/scrub"
import { writeRunSummary } from "../helpers/tracked-call"
import { planCatalog, PlanProduct, ProductPlan } from "../helpers/plan-variants"
import type { TridataCatalog } from "./download-catalog"

const SAMPLE = 50

export type SyncVariantsSummary = {
  status: "success" | "failed" | "skipped"
  dry_run: boolean
  error?: string
  products: number
  sizeOptionsAdded: number
  optionValuesAdded: number
  variantsAdopted: number
  variantsUpdated: number
  variantsCreated: number
  variantsUnchanged: number
  orphanVariants: number
  skippedKombis: number
  priceDiffs: number
  /** Open carts with a line item of a variant that takes over the first size. */
  affectedOpenCarts: number
  invalidMappings: { handle: string; reason: string }[]
  missingArtikel: { handle: string; artikelnummer: string }[]
  conflicts: { artikelnummer: string; handles: string[] }[]
  unassignedArtikelCount: number
  unassignedArtikel: string[]
  failed: { handle: string; error: string }[]
  /** Per product, only those with something to report. */
  perProduct: Record<string, unknown>[]
}

/** Loads the products that carry `metadata.tridata_artikel`, in the planner's shape. */
export async function loadPlanProducts(container: MedusaContainer): Promise<PlanProduct[]> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  // shortcut: loads every product and filters in memory (51 today); filter in SQL past a few thousand.
  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "metadata",
      "options.id",
      "options.title",
      "options.values.value",
      "variants.id",
      "variants.title",
      "variants.sku",
      "variants.ean",
      "variants.barcode",
      "variants.manage_inventory",
      "variants.allow_backorder",
      "variants.options.value",
      "variants.options.option.title",
      "variants.prices.amount",
      "variants.prices.currency_code",
      "variants.prices.price_rules.attribute",
      "variants.prices.price_rules.value",
    ],
  })
  const products = (data as any[]).filter((p) => p.metadata?.tridata_artikel != null)
  if (!products.length) return []

  // Real variant <-> image links (query/Store API add unlinked "general" images to every variant).
  // listProductImages is generated for the ProductImage model but not declared on IProductModuleService.
  const productModule = container.resolve(Modules.PRODUCT) as unknown as {
    listProductImages: (
      filters: { product_id: string[] },
      config: { relations: string[]; take: null }
    ) => Promise<{ id: string; variants?: { id: string }[] }[]>
  }
  const images = await productModule.listProductImages(
    { product_id: products.map((p) => p.id) },
    { relations: ["variants"], take: null }
  )
  const imagesByVariant = new Map<string, string[]>()
  for (const image of images) {
    for (const v of image.variants ?? []) {
      imagesByVariant.set(v.id, [...(imagesByVariant.get(v.id) ?? []), image.id])
    }
  }

  return products.map((p) => ({
    id: p.id,
    handle: p.handle,
    mapping: p.metadata.tridata_artikel,
    options: (p.options ?? []).map((o: any) => ({
      id: o.id,
      title: o.title,
      values: (o.values ?? []).map((v: any) => ({ value: v.value })),
    })),
    variants: (p.variants ?? []).map((v: any) => ({
      id: v.id,
      title: v.title,
      sku: v.sku ?? null,
      ean: v.ean ?? null,
      barcode: v.barcode ?? null,
      manage_inventory: !!v.manage_inventory,
      allow_backorder: !!v.allow_backorder,
      values: Object.fromEntries(
        (v.options ?? [])
          .filter((o: any) => o?.option?.title)
          .map((o: any) => [o.option.title, o.value])
      ),
      prices: (v.prices ?? []).map((price: any) => ({
        amount: Number(price.amount),
        currency_code: price.currency_code,
        ...(price.price_rules?.length
          ? {
              rules: Object.fromEntries(
                price.price_rules.map((r: any) => [r.attribute, String(r.value)])
              ),
            }
          : {}),
      })),
      image_ids: imagesByVariant.get(v.id) ?? [],
    })),
  }))
}

async function countAffectedCarts(container: MedusaContainer, variantIds: Set<string>) {
  if (!variantIds.size) return 0
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  // shortcut: reads every open cart (62 in dev); use a line-item filter once carts pile up.
  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "completed_at", "items.variant_id"],
  })
  return (data as any[]).filter(
    (c) => !c.completed_at && (c.items ?? []).some((i: any) => variantIds.has(i?.variant_id))
  ).length
}

/** Writes one product's plan: options first, then the variants that take a Kombi, then new ones. */
async function applyProductPlan(container: MedusaContainer, plan: ProductPlan) {
  if (plan.newOptions.length || plan.addValues.length) {
    await createAndLinkProductOptionsToProductWorkflow(container).run({
      input: {
        product_id: plan.product_id,
        add: plan.newOptions.map((o) => ({ ...o, is_exclusive: true })),
        update: plan.addValues.map((a) => ({
          product_option_id: a.option_id,
          add: a.values.map((value) => ({ value })),
        })),
      },
    })
  }
  if (plan.updates.length) {
    await updateProductVariantsWorkflow(container).run({
      input: {
        product_variants: plan.updates.map(({ adopted: _adopted, ...u }) => u),
      },
    })
  }
  if (plan.creates.length) {
    const { result } = await createProductVariantsWorkflow(container).run({
      input: {
        product_variants: plan.creates.map(
          ({ image_ids: _images, copied_from: _from, ...c }) => ({ ...c, product_id: plan.product_id })
        ),
      },
    })
    const idBySku = new Map(result.map((v) => [v.sku, v.id]))
    for (const create of plan.creates) {
      const variantId = idBySku.get(create.sku)
      if (variantId && create.image_ids.length) {
        await batchVariantImagesWorkflow(container).run({
          input: { variant_id: variantId, add: create.image_ids },
        })
      }
    }
  }
}

/**
 * Sizes as variants (catalog sync, A2). `dry_run` (the default) only plans and
 * reports. A real run writes product by product; a failure stops that product
 * only, and a second run completes it (the plan is idempotent).
 */
export const syncTridataVariantsStep = createStep(
  "sync-tridata-variants",
  async (input: { dry_run: boolean; catalog: TridataCatalog }, { container }) => {
    const { dry_run, catalog } = input
    const summary: SyncVariantsSummary = {
      status: catalog.status,
      dry_run,
      error: catalog.error,
      products: 0,
      sizeOptionsAdded: 0,
      optionValuesAdded: 0,
      variantsAdopted: 0,
      variantsUpdated: 0,
      variantsCreated: 0,
      variantsUnchanged: 0,
      orphanVariants: 0,
      skippedKombis: 0,
      priceDiffs: 0,
      affectedOpenCarts: 0,
      invalidMappings: [],
      missingArtikel: [],
      conflicts: [],
      unassignedArtikelCount: 0,
      unassignedArtikel: [],
      failed: [],
      perProduct: [],
    }
    if (catalog.status !== "success") {
      return new StepResponse(summary)
    }

    const plan = planCatalog(
      await loadPlanProducts(container),
      catalog.artikel,
      catalog.kombis,
      catalog.groessen
    )
    const adoptedIds = new Set(
      plan.products.flatMap((p) => p.updates.filter((u) => u.adopted).map((u) => u.id))
    )
    Object.assign(summary, {
      products: plan.products.length,
      affectedOpenCarts: await countAffectedCarts(container, adoptedIds),
      invalidMappings: plan.invalidMappings,
      missingArtikel: plan.missingArtikel.slice(0, SAMPLE),
      conflicts: plan.conflicts.slice(0, SAMPLE),
      unassignedArtikelCount: plan.unassignedArtikel.length,
      unassignedArtikel: plan.unassignedArtikel.slice(0, SAMPLE),
    })

    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    for (const p of plan.products) {
      let ok = true
      if (!dry_run) {
        try {
          await applyProductPlan(container, p)
        } catch (e) {
          ok = false
          const error = scrubError((e as Error).message)
          summary.failed.push({ handle: p.handle, error })
          logger.error(`[tridata] catalog sync failed for ${p.handle}: ${error}`)
        }
      }
      if (ok) {
        summary.sizeOptionsAdded += p.newOptions.length
        summary.optionValuesAdded += p.addValues.reduce((n, a) => n + a.values.length, 0)
        summary.variantsAdopted += p.updates.filter((u) => u.adopted).length
        summary.variantsUpdated += p.updates.filter((u) => !u.adopted).length
        summary.variantsCreated += p.creates.length
      }
      summary.variantsUnchanged += p.unchanged
      summary.orphanVariants += p.orphans.length
      summary.skippedKombis += p.skippedKombis.length
      summary.priceDiffs += p.priceDiffs.length
      const changes = p.newOptions.length + p.addValues.length + p.updates.length + p.creates.length
      if (changes || p.orphans.length || p.skippedKombis.length || p.priceDiffs.length) {
        summary.perProduct.push({
          handle: p.handle,
          ...(p.newOptions.length ? { newSizeOption: p.newOptions[0].values } : {}),
          ...(p.addValues.length ? { addValues: p.addValues.map(({ title, values }) => ({ title, values })) } : {}),
          adopt: p.updates.filter((u) => u.adopted).length,
          update: p.updates.filter((u) => !u.adopted).length,
          create: p.creates.length,
          unchanged: p.unchanged,
          ...(p.creates.some((c) => c.copied_from === "tridata") ? { createdWithTridataPrice: p.creates.filter((c) => c.copied_from === "tridata").map((c) => c.sku) } : {}),
          ...(p.orphans.length ? { orphans: p.orphans.map((o) => o.title) } : {}),
          ...(p.skippedKombis.length ? { skippedKombis: p.skippedKombis.slice(0, 10) } : {}),
          ...(p.priceDiffs.length ? { priceDiffs: p.priceDiffs.slice(0, 10) } : {}),
          ...(p.newColorNames.length ? { newColorNames: p.newColorNames } : {}),
        })
      }
    }
    if (summary.failed.length) {
      summary.status = "failed"
      summary.error = `${summary.failed.length} product(s) failed`
    }
    return new StepResponse(summary)
  }
)

/** Writes the run summary (sync log "sync-catalog") and the catalog cursor. */
export const finalizeTridataCatalogStep = createStep(
  "finalize-tridata-catalog",
  async (
    input: { startedAt: number; summary: Record<string, unknown> & { status: string; dry_run: boolean; error?: string } },
    { container }
  ) => {
    const { summary } = input
    if (summary.status !== "skipped") {
      await writeRunSummary(container, {
        functionName: summary.dry_run ? "sync-catalog-dry-run" : "sync-catalog",
        direction: "inbound",
        status: summary.status === "success" ? "success" : "failed",
        durationMs: Date.now() - input.startedAt,
        summary,
        error: summary.error,
      })
    }
    return new StepResponse(summary)
  }
)
