import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type {
  TridataArtikel,
  TridataGrFaKombi,
  TridataGroesse,
} from "../../../lib/tridata/types"
import {
  ensureTridataConfigured,
  getTridataClient,
  trackedCall,
} from "../helpers/tracked-call"

export type TridataCatalog = {
  status: "success" | "failed" | "skipped"
  error?: string
  artikel: TridataArtikel[]
  kombis: TridataGrFaKombi[]
  groessen: TridataGroesse[]
}

/** DownloadArtikelAll + DownloadGrFaKombi + DownloadGroesse, without the raw XML. */
export const downloadTridataCatalogStep = createStep(
  "download-tridata-catalog",
  async (_input: Record<string, never>, { container }) => {
    const empty: TridataCatalog = { status: "skipped", artikel: [], kombis: [], groessen: [] }
    if (!ensureTridataConfigured(container)) {
      return new StepResponse(empty)
    }
    const client = getTridataClient(container)
    const ctx = (functionName: string) =>
      ({ functionName, direction: "inbound", entityType: "catalog" }) as const
    const count = <T>(data: T[]) => ({ records: data.length })

    const artikel = await trackedCall(container, ctx("DownloadArtikelAll"), () => client.downloadArtikelAll(), count)
    if (!artikel.ok) {
      return new StepResponse({ ...empty, status: "failed", error: artikel.error.message } as TridataCatalog)
    }
    const kombis = await trackedCall(container, ctx("DownloadGrFaKombi"), () => client.downloadGrFaKombi(), count)
    if (!kombis.ok) {
      return new StepResponse({ ...empty, status: "failed", error: kombis.error.message } as TridataCatalog)
    }
    const groessen = await trackedCall(container, ctx("DownloadGroesse"), () => client.downloadGroesse(), count)
    if (!groessen.ok) {
      return new StepResponse({ ...empty, status: "failed", error: groessen.error.message } as TridataCatalog)
    }
    const catalog: TridataCatalog = {
      status: "success",
      artikel: artikel.data.map((a) => ({ ...a, raw: {} })),
      kombis: kombis.data.map((k) => ({ ...k, raw: {} })),
      groessen: groessen.data.map((g) => ({ ...g, raw: {} })),
    }
    return new StepResponse(catalog)
  }
)
