/**
 * Brings the two stock locations of an existing database up to date with
 * business-data/ (address, phone, metadata.email), matched by name. Only
 * updates: never creates, deletes or renames. Prints what it changed; a
 * second run changes nothing.
 *
 *   make sync-locations
 *   (cd apps/backend && npx medusa exec ./src/scripts/sync-locations.ts)
 */
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateStockLocationsWorkflow } from "@medusajs/medusa/core-flows"

import { stockLocationChanges, type CurrentStockLocation } from "../lib/store-locations"

export default async function syncLocations({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name", "metadata", "address.*"],
  })
  const { updates, missing } = stockLocationChanges(data as CurrentStockLocation[])

  for (const u of updates) {
    await updateStockLocationsWorkflow(container).run({
      input: { selector: { id: u.id }, update: u.update },
    })
    console.log(`${u.name}:\n  ${u.changes.join("\n  ")}`)
  }
  for (const name of missing) {
    console.log(`${name}: no stock location with this name, left alone (this script never creates one)`)
  }
  console.log(updates.length ? `sync-locations: updated ${updates.length}` : "sync-locations: nothing to change")
}
