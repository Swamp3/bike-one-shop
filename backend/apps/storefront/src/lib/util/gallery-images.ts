type GalleryImage = {
  id: string
  metadata?: Record<string, unknown> | null
}

type GalleryVariant = { images?: { id: string }[] | null }

/**
 * Photos for the current selection, from the variant <-> image links: the union of
 * the images of every variant that matches the selection, in `product.images` order,
 * images linked to fewer variants first (variant-specific before shared shots; Medusa
 * lists an unlinked image under every variant).
 * Nothing linked (or no variant matches): the older tag rule, images whose
 * `metadata.option_title`/`option_value` is selected, then the untagged ones.
 * Self-check: `node scripts/check-gallery-images.mjs`.
 */
export function galleryImages<I extends GalleryImage>(
  images: I[],
  variants: GalleryVariant[],
  matchingVariants: GalleryVariant[],
  valueByTitle: (title: string) => string | undefined
): I[] {
  const linked = new Set(
    matchingVariants.flatMap((v) => (v.images ?? []).map((i) => i.id))
  )
  if (linked.size) {
    const links = (id: string) =>
      variants.filter((v) => v.images?.some((i) => i.id === id)).length
    // Array.prototype.sort is stable, so equal counts keep the rank order.
    return images
      .filter((image) => linked.has(image.id))
      .sort((a, b) => links(a.id) - links(b.id))
  }

  const tag = (image: I) => {
    const title = image.metadata?.option_title
    const value = image.metadata?.option_value
    return typeof title === "string" && typeof value === "string"
      ? { title, value }
      : undefined
  }
  return [
    ...images.filter((image) => {
      const t = tag(image)
      return t && valueByTitle(t.title) === t.value
    }),
    ...images.filter((image) => !tag(image)),
  ]
}
