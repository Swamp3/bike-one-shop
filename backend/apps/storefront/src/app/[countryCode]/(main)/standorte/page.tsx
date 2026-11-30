import { Metadata } from "next"

import PlpBreadcrumb from "@modules/store/components/plp-breadcrumb"
import StoreSelect from "@modules/store-locator/components/store-select"

export const metadata: Metadata = {
  title: "Standorte",
  description:
    "BikeOne Standorte in Oldenburg und Osnabrück – Adressen, Öffnungszeiten, Karte.",
}

export default function StandortePage() {
  return (
    <div className="pb-16">
      <PlpBreadcrumb items={[{ label: "Start", href: "/" }, { label: "Standorte" }]} />

      <div className="px-4 pt-3.5 md:px-6">
        <h1 className="m-0 font-heading text-bo-11 font-semibold leading-tight md:text-bo-h2">
          Standorte
        </h1>
        <p className="mt-1.5 max-w-[60ch] text-bo-base leading-relaxed text-bo-ink-muted">
          Wähle deine bevorzugte BikeOne-Filiale — für Beratung vor Ort, den
          Werkstatt-Kontakt und um sie im Header vorausgewählt zu haben.
        </p>

        <div className="mt-3 inline-flex items-start gap-2 rounded border border-bo-line bg-bo-wait-bg px-3 py-2.5 text-bo-2 leading-snug text-bo-wait">
          <span className="mt-[1px] tabular-nums text-bo-1 font-bold uppercase tracking-wide">
            Bald verfügbar
          </span>
          <span className="text-bo-ink-muted">
            — Click &amp; Collect als echte Bestellart (online reservieren,
            in der Filiale abholen) ist noch nicht buchbar. Es gibt aktuell
            keine Abholungs-Fulfillment-Option und keine
            filialgenauen Lagerbestände im Shop.
          </span>
        </div>
      </div>

      <div className="mt-5 px-4 md:px-6">
        <StoreSelect />
      </div>
    </div>
  )
}
