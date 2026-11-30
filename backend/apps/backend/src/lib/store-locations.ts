import { STORES, type Store } from "./business.generated"

/**
 * The two stores as Medusa stock locations, from business-data/
 * (business.generated.ts). Used by the seed (fresh database) and by
 * `make sync-locations` (existing database). `email` has no native
 * stock_location field yet (the planned `store-profile` module), so it lives
 * in `metadata`.
 */
export const stockLocationName = (store: Store) => `BikeOne ${store.name}`

export const stockLocationInput = (store: Store) => ({
  name: stockLocationName(store),
  address: {
    address_1: store.street,
    city: store.city,
    postal_code: store.postalCode,
    country_code: "de",
    phone: store.phone,
  },
  metadata: { email: store.email },
})

export type CurrentStockLocation = {
  id: string
  name: string
  address?: {
    address_1?: string | null
    city?: string | null
    postal_code?: string | null
    country_code?: string | null
    phone?: string | null
  } | null
  metadata?: Record<string, unknown> | null
}

export type StockLocationChange = {
  id: string
  name: string
  /** "field: old -> new", one per changed field. */
  changes: string[]
  update: {
    address: ReturnType<typeof stockLocationInput>["address"]
    metadata: Record<string, unknown>
  }
}

/**
 * What `sync-locations` must change: one entry per location whose address,
 * phone or metadata.email differs from the store data (matched by name).
 * `missing` lists stores without a location: the script reports them and
 * never creates, deletes or renames anything.
 */
export function stockLocationChanges(
  current: CurrentStockLocation[],
  stores: readonly Store[] = STORES
): { updates: StockLocationChange[]; missing: string[] } {
  const updates: StockLocationChange[] = []
  const missing: string[] = []
  for (const store of stores) {
    const want = stockLocationInput(store)
    const location = current.find((l) => l.name === want.name)
    if (!location) {
      missing.push(want.name)
      continue
    }
    const changes: string[] = []
    for (const [field, value] of Object.entries(want.address)) {
      const have = location.address?.[field as keyof typeof want.address] ?? ""
      if (have !== value) changes.push(`${field}: ${have || "(empty)"} -> ${value}`)
    }
    const haveEmail = location.metadata?.email ?? ""
    if (haveEmail !== want.metadata.email) {
      changes.push(`metadata.email: ${haveEmail || "(empty)"} -> ${want.metadata.email}`)
    }
    if (changes.length) {
      updates.push({
        id: location.id,
        name: location.name,
        changes,
        // Keeps every other metadata key; the address is upserted field by field.
        update: { address: want.address, metadata: { ...location.metadata, ...want.metadata } },
      })
    }
  }
  return { updates, missing }
}
