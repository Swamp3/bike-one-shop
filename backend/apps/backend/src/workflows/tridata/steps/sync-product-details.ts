import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  updateProductsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import { scrubError } from "../../../lib/scrub"
import { DetailsProduct, planProductDetails } from "../helpers/plan-details"
import type { TridataCatalog } from "./download-catalog"

const SAMPLE = 50

export type SyncDetailsSummary = {
  status: "success" | "failed" | "skipped"
  dry_run: boolean
  descriptions: number
  tridataInfo: number
  weights: number
  /** Products whose mapped Artikel carry different texts (the first one is used). */
  descriptionDiffers: { handle: string; artikel: string[] }[]
  failed: { handle: string; error: string }[]
}

/**
 * Product texts and weights from TriCon (A3, first table). Same dry-run rule as
 * the variant sync; runs after it, so new size variants get their weight too.
 */
export const syncTridataProductDetailsStep = createStep(
  "sync-tridata-product-details",
  async (input: { dry_run: boolean; catalog: TridataCatalog }, { container }) => {
    const { dry_run, catalog } = input
    const summary: SyncDetailsSummary = {
      status: catalog.status,
      dry_run,
      descriptions: 0,
      tridataInfo: 0,
      weights: 0,
      descriptionDiffers: [],
      failed: [],
    }
    if (catalog.status !== "success") {
      return new StepResponse(summary)
    }
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    // shortcut: all products, filtered in memory (51 today), as in sync-variants.
    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "handle", "description", "metadata", "variants.id", "variants.sku", "variants.weight"],
    })
    const products = (data as unknown as DetailsProduct[]).filter(
      (p) => p.metadata?.tridata_artikel != null
    )
    const plans = planProductDetails(products, catalog.artikel, catalog.kombis)

    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    for (const plan of plans) {
      if (plan.descriptionDiffers.length) {
        summary.descriptionDiffers.push({ handle: plan.handle, artikel: plan.descriptionDiffers })
      }
      try {
        if (!dry_run && (plan.description !== undefined || plan.tridata)) {
          const current = products.find((p) => p.id === plan.product_id)?.metadata ?? {}
          await updateProductsWorkflow(container).run({
            input: {
              products: [
                {
                  id: plan.product_id,
                  ...(plan.description !== undefined ? { description: plan.description } : {}),
                  ...(plan.tridata ? { metadata: { ...current, tridata: plan.tridata } } : {}),
                },
              ],
            },
          })
        }
        if (!dry_run && plan.weights.length) {
          await updateProductVariantsWorkflow(container).run({
            input: { product_variants: plan.weights },
          })
        }
        summary.descriptions += plan.description !== undefined ? 1 : 0
        summary.tridataInfo += plan.tridata ? 1 : 0
        summary.weights += plan.weights.length
      } catch (e) {
        const error = scrubError((e as Error).message)
        summary.failed.push({ handle: plan.handle, error })
        logger.error(`[tridata] product details sync failed for ${plan.handle}: ${error}`)
      }
    }
    summary.descriptionDiffers = summary.descriptionDiffers.slice(0, SAMPLE)
    if (summary.failed.length) summary.status = "failed"
    return new StepResponse(summary)
  }
)
