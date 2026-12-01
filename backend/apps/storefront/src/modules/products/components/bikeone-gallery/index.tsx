"use client"

import { HttpTypes } from "@medusajs/types"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { galleryImages } from "@lib/util/gallery-images"
import { useProductOptionsContext } from "@modules/products/components/product-options-context"

type BikeOneGalleryProps = {
  product: HttpTypes.StoreProduct
}

/**
 * Gallery photos for the shopper's *current* selection, swipeable and
 * clickable via the thumbnails, plus the honest "Produktfoto folgt"
 * placeholder when the product has no photo at all.
 *
 * Which photos: the images linked to the variants that match the selection
 * (`galleryImages`, selection shared with `ProductActions` through
 * `ProductOptionsProvider`), so switching Schaltung changes the photo too.
 * Products without variant <-> image links fall back to the
 * `image.metadata.option_title`/`option_value` tags plus untagged photos.
 */
const BikeOneGallery = ({ product }: BikeOneGalleryProps) => {
  const { getOptionValueByTitle, matchingVariants } =
    useProductOptionsContext()
  const trackRef = useRef<HTMLDivElement>(null)
  const frame = useRef(0)
  const [active, setActive] = useState(0)

  const images = galleryImages(
    product.images ?? [],
    product.variants ?? [],
    matchingVariants,
    getOptionValueByTitle
  )

  const selectedColor = getOptionValueByTitle("Farbe")

  // A new selection shows a different set of photos: start at the first one.
  const imageKey = images.map((image) => image.id).join()
  useEffect(() => {
    setActive(0)
    trackRef.current?.scrollTo({ left: 0, behavior: "instant" })
  }, [imageKey])

  const goTo = (index: number) => {
    const track = trackRef.current
    if (!track) return
    const next = Math.min(Math.max(index, 0), images.length - 1)
    // Smooth only where the shopper allows motion (motion-safe:scroll-smooth on the track).
    track.scrollTo({ left: next * track.clientWidth })
  }

  const onScroll = () => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const track = trackRef.current
      if (track) setActive(Math.round(track.scrollLeft / track.clientWidth))
    })
  }

  if (images.length > 0) {
    const arrow =
      "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-bo-line-strong bg-bo-surface text-bo-ink transition-colors hover:border-bo-ink hover:bg-bo-surface-2 disabled:invisible touch:h-11 touch:w-11 md:flex"

    return (
      <div className="md:sticky md:top-[140px]">
        <div className="photo-well relative overflow-hidden rounded-xl border border-bo-line">
          <div
            ref={trackRef}
            onScroll={onScroll}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") goTo(active - 1)
              else if (e.key === "ArrowRight") goTo(active + 1)
              else return
              e.preventDefault()
            }}
            tabIndex={images.length > 1 ? 0 : undefined}
            role="group"
            aria-roledescription="Karussell"
            aria-label={`${product.title} Bilder`}
            className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-bo-focus motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
          >
            {images.map((image, i) => (
              <div
                key={image.id}
                className="relative aspect-[4/3] w-full shrink-0 snap-center"
              >
                <Image
                  src={image.url}
                  alt={
                    selectedColor
                      ? `${product.title} — ${selectedColor}`
                      : product.title
                  }
                  fill
                  className="object-contain"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority={i === 0}
                />
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Vorheriges Bild"
                disabled={active === 0}
                onClick={() => goTo(active - 1)}
                className={`${arrow} left-2`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Nächstes Bild"
                disabled={active === images.length - 1}
                onClick={() => goTo(active + 1)}
                className={`${arrow} right-2`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
              <span
                aria-live="polite"
                className="absolute bottom-2 right-2 rounded-full bg-[color-mix(in_srgb,var(--bo-ink)_70%,transparent)] px-2 py-0.5 tabular-nums text-bo-1 text-bo-bg md:hidden"
              >
                {active + 1} / {images.length}
              </span>
            </>
          )}
        </div>
        {images.length > 1 && (
          // Padding with a matching negative margin, so the scroll row does not clip the 3px + 3px focus ring.
          <div className="-mx-1.5 -mb-1.5 mt-1 hidden gap-2 overflow-x-auto p-1.5 md:flex">
            {images.map((image, i) => (
              <button
                key={image.id}
                type="button"
                aria-label={`Bild ${i + 1} von ${images.length}`}
                aria-current={i === active}
                onClick={() => goTo(i)}
                className={`photo-well relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border transition-colors ${
                  i === active
                    ? "border-bo-accent ring-1 ring-bo-accent"
                    : "border-bo-line hover:border-bo-line-strong"
                }`}
              >
                <Image
                  src={image.url}
                  alt=""
                  fill
                  className="object-contain p-1"
                  sizes="80px"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="md:sticky md:top-[140px]">
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-bo-line bg-bo-surface-2 p-bo-5">
        <div className="text-center text-bo-2 text-bo-ink-muted">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="mx-auto mb-2 h-8 w-8 text-bo-ink-faint"
            aria-hidden="true"
          >
            <path d="M15.3 3.2H4.7c-.8 0-1.5.7-1.5 1.5v10.6c0 .8.7 1.5 1.5 1.5h10.6c.8 0 1.5-.7 1.5-1.5V4.7c0-.8-.7-1.5-1.5-1.5Z" />
            <path d="M7.9 9.2a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" />
            <path d="M16.7 12.6 13 9.2 5 16.7" />
          </svg>
          {selectedColor
            ? `Produktfoto folgt — Farbe: ${selectedColor}`
            : "Produktfoto folgt"}
          <br />
          {product.title}
        </div>
      </div>
    </div>
  )
}

export default BikeOneGallery
