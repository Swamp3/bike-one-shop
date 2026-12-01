/**
 * Development only: writes `product.metadata.tridata_artikel` (which TriCon Artikel
 * feed which product, and which Schaltung etc. each stands for) from the local
 * TriCon mock's `GET /api/items` (`source.productId`, `source.axes`). With real
 * TriCon data BikeOne maintains this mapping per model in the admin.
 *
 *   npx medusa exec ./src/scripts/assign-tridata-artikel-from-mock.ts            # dry run
 *   npx medusa exec ./src/scripts/assign-tridata-artikel-from-mock.ts apply      # write
 *
 * Refuses unless TRIDATA_ENDPOINT_URL points at localhost / 127.0.0.1.
 */
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import { canonicalJson } from "../lib/canonical-json"
import { getTridataConfig } from "../lib/tridata/config"

type MockItem = {
  ArtikelNummer: string
  GrFa: boolean
  source?: { productId?: string; handle?: string; axes?: Record<string, string> }
}

export default async function assignTridataArtikelFromMock({ container, args }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  // `medusa exec` passes extra positional words through; flags are rejected by its CLI.
  const apply = (args ?? []).some((a) => a.replace(/^-+/, "") === "apply")

  const endpoint = getTridataConfig().endpointUrl
  const url = endpoint ? new URL(endpoint) : null
  if (!url || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "TRIDATA_ENDPOINT_URL does not point at the local TriCon mock; refusing")
  }
  const itemsUrl = new URL("/api/items", url)
  const response = await fetch(itemsUrl)
  if (!response.ok) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `GET ${itemsUrl} answered ${response.status}`)
  }
  const items = (await response.json()) as MockItem[]

  const byProduct = new Map<string, Record<string, Record<string, string>>>()
  for (const item of items) {
    const productId = item.source?.productId
    if (!item.GrFa || !productId) continue
    const mapping = byProduct.get(productId) ?? {}
    mapping[item.ArtikelNummer] = item.source?.axes ?? {}
    byProduct.set(productId, mapping)
  }

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "metadata"],
    filters: { id: [...byProduct.keys()] },
  })
  const updates = products
    .map((p) => ({ product: p, mapping: byProduct.get(p.id)! }))
    .filter(
      ({ product, mapping }) =>
        canonicalJson((product.metadata as Record<string, unknown> | null)?.tridata_artikel) !==
        canonicalJson(mapping)
    )
  const unknown = [...byProduct.keys()].filter((id) => !products.some((p) => p.id === id))

  logger.info(
    `${apply ? "Writing" : "Dry run:"} tridata_artikel for ${updates.length} product(s), ` +
      `${products.length - updates.length} already up to date, ${unknown.length} mock product(s) not in the shop`
  )
  for (const { product, mapping } of updates) {
    logger.info(`  ${product.handle}: ${Object.keys(mapping).length} Artikel`)
  }
  if (!apply || !updates.length) return

  await updateProductsWorkflow(container).run({
    input: {
      products: updates.map(({ product, mapping }) => ({
        id: product.id,
        metadata: { ...((product.metadata as Record<string, unknown> | null) ?? {}), tridata_artikel: mapping },
      })),
    },
  })
  logger.info("Done.")
}
