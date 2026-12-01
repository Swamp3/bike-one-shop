import { Suspense } from "react"
import { notFound } from "next/navigation"

import { HttpTypes } from "@medusajs/types"
import { parseBikeDetails } from "@lib/util/bike-details"
import { getBaseURL } from "@lib/util/env"
import { SHIPPING_COSTS_NOTE } from "@lib/util/shipping-note"
import BikeOneGallery from "@modules/products/components/bikeone-gallery"
import ManufacturerInfo from "@modules/products/components/manufacturer-info"
import BikeOneGeometryTable from "@modules/products/components/bikeone-geometry-table"
import BikeOneSpecTable from "@modules/products/components/bikeone-spec-table"
import {
  geometrySizes,
  overviewRows,
} from "@modules/products/components/bikeone-spec-table/sections"
import ProductActions from "@modules/products/components/product-actions"
import { ProductOptionsProvider } from "@modules/products/components/product-options-context"
import RelatedProducts from "@modules/products/components/related-products"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import PlpBreadcrumb from "@modules/store/components/plp-breadcrumb"

import ProductActionsWrapper from "./product-actions-wrapper"
import { buildProductJsonLd } from "./product-json-ld"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

const ProductTemplate = ({
  product,
  region,
  countryCode,
}: ProductTemplateProps) => {
  if (!product || !product.id) {
    return notFound()
  }

  const productUrl = `${getBaseURL()}/${countryCode}/products/${product.handle}`
  const productJsonLd = buildProductJsonLd(product, productUrl)

  // Sections and the anchor links to them: only what has data.
  const details = parseBikeDetails(product.metadata?.details)
  const hasSpecs =
    overviewRows(product).length > 0 ||
    !!product.variants?.some((v) => v.weight) ||
    !!details?.specs?.length
  const hasGeometry = geometrySizes(product, details).length > 0
  const sections = [
    product.description && { id: "beschreibung", label: "Beschreibung" },
    hasSpecs && { id: "ausstattung", label: "Ausstattung" },
    { id: "herstellerinformationen", label: "Herstellerinformationen" },
    hasGeometry && { id: "geometrie", label: "Geometrie" },
    { id: "versand", label: "Versand & Rückgabe" },
  ].filter((s): s is { id: string; label: string } => !!s)

  return (
    <div className="pb-10">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PlpBreadcrumb
        items={[
          { label: "Start", href: "/" },
          { label: "Fahrräder", href: "/store" },
          ...(product.categories?.[0]
            ? [
                {
                  label: product.categories[0].name,
                  href: `/categories/${product.categories[0].handle}`,
                },
              ]
            : []),
          { label: product.title },
        ]}
      />

      <ProductOptionsProvider product={product}>
        <div className="mt-4 grid grid-cols-1 gap-6 px-4 md:grid-cols-2 md:gap-12 md:px-6">
          <BikeOneGallery product={product} />

          <div className="flex flex-col gap-3.5">
            {product.collection?.title && (
              <p className="eyebrow">
                {product.collection.title}
              </p>
            )}
            <h1 className="m-0">
              {product.title}
            </h1>

            <Suspense
              fallback={
                <ProductActions disabled product={product} region={region} />
              }
            >
              <ProductActionsWrapper id={product.id} region={region} />
            </Suspense>

            <div className="mt-1 flex flex-col gap-2 border-t border-bo-line pt-4 text-bo-2 text-bo-ink-muted">
              <div className="flex items-start gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="mt-0.5 h-4 w-4 shrink-0 text-bo-ink-faint"
                  aria-hidden="true"
                >
                  <rect x="1" y="3" width="15" height="13" rx="1" />
                  <path d="M16 8h4l3 3v5h-7z" />
                  <circle cx="5.5" cy="18.5" r="2" />
                  <circle cx="18.5" cy="18.5" r="2" />
                </svg>
                <span>
                  Versand per Spedition (Fahrrad vormontiert &amp; fahrfertig
                  eingestellt). Click &amp; Collect in unseren Stores: bald
                  verfügbar. {SHIPPING_COSTS_NOTE}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4 shrink-0 text-bo-ink-faint"
                  aria-hidden="true"
                >
                  <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                Bikefitting vor Ort — Oldenburg &amp; Osnabrück
              </div>
              <div className="flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4 shrink-0 text-bo-ink-faint"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 0 3-6.7" />
                  <path d="M3 4v5h5" />
                </svg>
                <LocalizedClientLink
                  href="/widerrufsrecht"
                  className="link touch:inline-flex touch:min-h-11 touch:items-center"
                >
                  14 Tage Widerrufsrecht bei Online-Bestellungen
                </LocalizedClientLink>
              </div>
            </div>
          </div>
        </div>

        <nav aria-label="Abschnitte der Produktseite" className="mt-6 border-y border-bo-line px-4 md:px-6">
          <ul className="m-0 flex list-none flex-wrap gap-x-6 p-0">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="inline-flex min-h-11 items-center text-bo-2 font-semibold text-bo-ink hover:text-bo-accent-strong"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {product.description && (
          <section id="beschreibung" className="scroll-mt-24 px-4 py-7 md:px-6 md:py-9">
            <h2 className="m-0 mb-4">
              Beschreibung
            </h2>
            <p className="m-0 max-w-[46rem] whitespace-pre-line text-bo-base text-bo-ink">
              {product.description}
            </p>
          </section>
        )}

        {/* Two columns from 48rem, on the same lines as gallery and buy box above. */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {hasSpecs && (
            <section id="ausstattung" className="scroll-mt-24 px-4 py-7 md:px-6 md:py-9">
              <h2 className="m-0 mb-4">
                Ausstattung
              </h2>
              <BikeOneSpecTable product={product} details={details} />
            </section>
          )}

          {/* Inside the provider: shows the SKU of the selected variant. */}
          <ManufacturerInfo product={product} />
        </div>

        {hasGeometry && (
          <section id="geometrie" className="scroll-mt-24 px-4 py-7 md:px-6 md:py-9">
            <h2 className="m-0 mb-4">
              Geometrie
            </h2>
            <BikeOneGeometryTable product={product} details={details} />
          </section>
        )}
      </ProductOptionsProvider>

      <section id="versand" className="scroll-mt-24 px-4 py-7 md:px-6 md:py-9">
        <h2 className="m-0 mb-4">
          Versand &amp; Rückgabe
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            {
              title: "Versand per Spedition",
              body: `Fahrrad vormontiert und fahrfertig eingestellt. ${SHIPPING_COSTS_NOTE}`,
            },
            {
              title: "Click & Collect",
              // Switch back to the real description once pickup orders exist
              // (TODO.md: Real Click & Collect order fulfillment).
              body: "Bald verfügbar: Bestellung im Shop und Abholung in Oldenburg oder Osnabrück.",
            },
            {
              title: "Widerrufsrecht",
              body: (
                <>
                  14 Tage Widerrufsrecht bei Online-Bestellungen. Alle
                  Einzelheiten in unserer{" "}
                  <LocalizedClientLink
                    href="/widerrufsrecht"
                    className="link"
                  >
                    Widerrufsbelehrung
                  </LocalizedClientLink>
                  .
                </>
              ),
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-bo-line bg-bo-surface p-bo-5"
            >
              <h3 className="m-0 mb-2 text-bo-8">
                {item.title}
              </h3>
              <p className="m-0 text-bo-2 leading-relaxed text-bo-ink-muted">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 py-7 md:px-6 md:py-9">
        <h2 className="m-0 mb-4">
          Das könnte dir auch gefallen
        </h2>
        <Suspense fallback={null}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </section>
    </div>
  )
}

export default ProductTemplate
