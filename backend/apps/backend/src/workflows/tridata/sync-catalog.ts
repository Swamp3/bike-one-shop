import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { linkTridataProductsWorkflow } from "./link-products"
import { downloadTridataCatalogStep } from "./steps/download-catalog"
import { syncTridataProductDetailsStep } from "./steps/sync-product-details"
import {
  finalizeTridataCatalogStep,
  syncTridataVariantsStep,
} from "./steps/sync-variants"

export type SyncTridataCatalogInput = {
  /** Default true: plan and report only, write nothing. */
  dry_run?: boolean
}

/**
 * Catalog sync (plan `.working-files/pdp-sizes-geometry`, A2/A3): TriCon Artikel,
 * Kombis and sizes -> size option and one variant per Kombi on the products
 * mapped in `metadata.tridata_artikel`; description, weights and
 * `metadata.tridata` from the Artikel; then the usual SKU linking
 * (`linkTridataProductsWorkflow`) so the stock sync picks the variants up.
 */
export const syncTridataCatalogWorkflow = createWorkflow(
  "sync-tridata-catalog",
  (input: SyncTridataCatalogInput) => {
    const startedAt = transform({ input }, () => Date.now())
    const dryRun = transform({ input }, ({ input }) => input.dry_run !== false)
    const catalog = downloadTridataCatalogStep({})
    const variants = syncTridataVariantsStep({ dry_run: dryRun, catalog })
    const details = syncTridataProductDetailsStep({ dry_run: dryRun, catalog })
    const linked = when(
      "tridata-catalog-written",
      { variants },
      ({ variants }) => !variants.dry_run && variants.status !== "skipped" && !!variants.products
    ).then(() => linkTridataProductsWorkflow.runAsStep({ input: {} }))
    const summary = transform({ variants, details, linked }, ({ variants, details, linked }) => ({
      ...variants,
      status: variants.status === "success" && details.status === "failed" ? "failed" : variants.status,
      details,
      link: linked ?? null,
    }))
    const result = finalizeTridataCatalogStep({ startedAt, summary })
    return new WorkflowResponse(result)
  }
)

export default syncTridataCatalogWorkflow
