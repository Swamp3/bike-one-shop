import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { runExclusive } from "../../../../lib/tridata/run-guard"
import { syncTridataCatalogWorkflow } from "../../../../workflows/tridata"
import { alreadyRunning, requireConfigured } from "../helpers"
import type { AdminTridataSyncCatalogBodyType } from "../validators"

/** Catalog sync (sizes as variants). `{ "dry_run": true }` is the default: report only. */
export async function POST(
  req: MedusaRequest<AdminTridataSyncCatalogBodyType>,
  res: MedusaResponse
) {
  if (!requireConfigured(res)) {
    return
  }
  // Same key as link-products: the catalog sync runs the linking at its end.
  const run = await runExclusive("link-products", () =>
    syncTridataCatalogWorkflow(req.scope).run({
      input: { dry_run: req.validatedBody.dry_run },
    })
  )
  if (run.skipped) {
    return alreadyRunning(res)
  }
  res.json({ result: run.result.result })
}
