"use client"

import { matchesSelection } from "@lib/util/variant-selection"
import { HttpTypes } from "@medusajs/types"
import { isSizeOption } from "@modules/products/components/product-actions/option-title"
import { isEqual } from "lodash"
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

export type SelectedOptions = Record<string, string | undefined>

type ProductOptionsContextValue = {
  options: SelectedOptions
  setOptionValue: (optionId: string, value: string) => void
  /**
   * Look up the currently selected value for an option by its *title*
   * (e.g. "Farbe"), never by array position — `product.options` array
   * order is not consistent between products (see PLAN.md Task 12 §4).
   */
  getOptionValueByTitle: (title: string) => string | undefined
  /** `product.metadata.color_swatches`: colour name -> hex, edited in the admin's product metadata. */
  colorSwatches: unknown
  /** Variants that have a value for every option and match every *selected* option. */
  matchingVariants: HttpTypes.StoreProductVariant[]
  /** The one variant matching a complete selection, if any. */
  selectedVariant: HttpTypes.StoreProductVariant | undefined
}

const ProductOptionsContext = createContext<ProductOptionsContextValue | null>(
  null
)

const optionsAsKeymap = (
  variantOptions: HttpTypes.StoreProductVariant["options"]
) => {
  return variantOptions?.reduce((acc: Record<string, string>, varopt) => {
    if (varopt.option_id) acc[varopt.option_id] = varopt.value
    return acc
  }, {})
}

/**
 * The variant a product page opens with: `metadata.default_variant_id` if set
 * (editable in the admin's product metadata), otherwise the cheapest variant,
 * so the page starts at the same price the listing shows as "ab".
 */
const defaultVariant = (product: HttpTypes.StoreProduct) => {
  const variants = product.variants ?? []
  const configured = variants.find(
    (v) => v.id === product.metadata?.default_variant_id
  )
  const price = (v: HttpTypes.StoreProductVariant) =>
    v.calculated_price?.calculated_amount ?? Number.POSITIVE_INFINITY
  return configured ?? [...variants].sort((a, b) => price(a) - price(b))[0]
}

/**
 * The selection a page opens with: the default variant's values, except the size
 * (the shopper picks it, as on Canyon), unless there is only one size.
 */
const initialSelection = (product: HttpTypes.StoreProduct): SelectedOptions => {
  const selection: SelectedOptions = optionsAsKeymap(defaultVariant(product)?.options) ?? {}
  for (const option of product.options ?? []) {
    if (isSizeOption(option.title) && (option.values?.length ?? 0) > 1) {
      delete selection[option.id]
    }
  }
  return selection
}

/**
 * Owns the single source of truth for the shopper's option selection
 * (Schaltung, Farbe, Größe, ...) on a PDP, so it can be shared between
 * `ProductActions` (selected variant, price, availability), `BikeOneGallery`
 * (photos of the matching variants) and the spec/geometry sections, without
 * any of them building its own parallel state.
 */
export function ProductOptionsProvider({
  product,
  children,
}: {
  product: HttpTypes.StoreProduct
  children: React.ReactNode
}) {
  // Preselect everything but the size, so price and photos are right from the start.
  const [options, setOptions] = useState<SelectedOptions>(() =>
    initialSelection(product)
  )

  // A shared link (?v_id=...) wins over the default. Read on the client only,
  // so the page needs no Suspense boundary for useSearchParams.
  const [urlRead, setUrlRead] = useState(false)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("v_id")
    const fromUrl = product.variants?.find((v) => v.id === id)
    if (fromUrl) setOptions(optionsAsKeymap(fromUrl.options) ?? {})
    setUrlRead(true)
  }, [product.variants])

  // Keep ?v_id= in step with the selection, but only after the link was read:
  // writing earlier replaced a shared variant with the default one.
  // replaceState instead of router.replace: no server round trip per click.
  useEffect(() => {
    if (!urlRead) return
    const variant = product.variants?.find((v) =>
      isEqual(optionsAsKeymap(v.options), options)
    )
    const params = new URLSearchParams(window.location.search)
    if (params.get("v_id") === (variant?.id ?? null)) return
    if (variant) params.set("v_id", variant.id)
    else params.delete("v_id")
    const query = params.toString()
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + (query ? `?${query}` : "")
    )
  }, [urlRead, options, product.variants])

  const setOptionValue = (optionId: string, value: string) => {
    setOptions((prev) => ({
      ...prev,
      [optionId]: value,
    }))
  }

  const getOptionValueByTitle = (title: string) => {
    const option = product.options?.find((o) => o.title === title)
    if (!option) {
      return undefined
    }
    return options[option.id]
  }

  const matchingVariants = useMemo(
    () =>
      (product.variants ?? []).filter((v) =>
        matchesSelection(v, product.options ?? [], options)
      ),
    [product.options, product.variants, options]
  )

  const selectedVariant = useMemo(
    () =>
      (product.options ?? []).every((o) => options[o.id] !== undefined)
        ? matchingVariants[0]
        : undefined,
    [product.options, options, matchingVariants]
  )

  const value = useMemo(
    () => ({
      options,
      setOptionValue,
      getOptionValueByTitle,
      colorSwatches: product.metadata?.color_swatches,
      matchingVariants,
      selectedVariant,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options, product.options, matchingVariants, selectedVariant]
  )

  return (
    <ProductOptionsContext.Provider value={value}>
      {children}
    </ProductOptionsContext.Provider>
  )
}

export function useProductOptionsContext() {
  const ctx = useContext(ProductOptionsContext)
  if (!ctx) {
    throw new Error(
      "useProductOptionsContext must be used within a ProductOptionsProvider"
    )
  }
  return ctx
}
