/**
 * Imports geometry and grouped equipment (`product.metadata.details`) from
 * `src/scripts/data/bike-details/<handle>.json` (format: `src/lib/bike-details/schema.ts`).
 * TriCon has neither, so these files come from manufacturer data, with source and date.
 *
 *   npx medusa exec ./src/scripts/import-bike-details.ts                       # dry run
 *   npx medusa exec ./src/scripts/import-bike-details.ts apply                 # write
 *   npx medusa exec ./src/scripts/import-bike-details.ts apply allow-example   # dev: also example files
 *
 * Files marked `"example": true` are never imported without `allow-example`.
 */
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import { BikeDetailsSchema, checkDetailsAgainstProduct } from "../lib/bike-details/schema"
import { canonicalJson } from "../lib/canonical-json"

const DIR = path.resolve(process.cwd(), "src", "scripts", "data", "bike-details")

export default async function importBikeDetails({ container, args }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  // `medusa exec` passes extra positional words through; flags are rejected by its CLI.
  const flags = new Set((args ?? []).map((a) => a.replace(/^-+/, "")))
  const apply = flags.has("apply")
  const allowExample = flags.has("allow-example")

  const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort()
  const updates: { id: string; metadata: Record<string, unknown> }[] = []
  let problems = 0
  for (const file of files) {
    const handle = file.replace(/\.json$/, "")
    const fail = (message: string) => {
      problems++
      logger.warn(`  ${file}: ${message}`)
    }
    let raw: unknown
    try {
      raw = JSON.parse(readFileSync(path.join(DIR, file), "utf8"))
    } catch (e) {
      fail(`kein gültiges JSON (${(e as Error).message})`)
      continue
    }
    const parsed = BikeDetailsSchema.safeParse(raw)
    if (!parsed.success) {
      fail(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "))
      continue
    }
    const details = parsed.data
    if (details.source.example && !allowExample) {
      logger.info(`  ${file}: Beispieldatei, übersprungen (nur mit allow-example)`)
      continue
    }
    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "metadata", "options.title", "options.values.value"],
      filters: { handle },
    })
    const product = data[0]
    if (!product) {
      fail(`kein Produkt mit Handle ${handle}`)
      continue
    }
    const options = Object.fromEntries(
      (product.options ?? []).map((o) => [o!.title, (o!.values ?? []).map((v) => v!.value)])
    )
    const mismatches = checkDetailsAgainstProduct(details, options)
    if (mismatches.length) {
      fail(mismatches.join("; "))
      continue
    }
    const metadata = (product.metadata as Record<string, unknown> | null) ?? {}
    if (canonicalJson(metadata.details) === canonicalJson(details)) {
      logger.info(`  ${file}: unverändert`)
      continue
    }
    logger.info(`  ${file}: ${apply ? "wird geschrieben" : "würde geschrieben"}${details.source.example ? " (Beispieldaten)" : ""}`)
    updates.push({ id: product.id, metadata: { ...metadata, details } })
  }

  logger.info(
    `${apply ? "Import" : "Probelauf"}: ${files.length} Datei(en), ${updates.length} zu schreiben, ${problems} mit Problemen`
  )
  if (apply && updates.length) {
    await updateProductsWorkflow(container).run({ input: { products: updates } })
    logger.info("Fertig.")
  }
}
