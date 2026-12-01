"use client"

import { addToCart } from "@lib/data/cart"
import { useIntersection } from "@lib/hooks/use-in-view"
import {
  ResolvedConfigurableSlot,
  ResolvedConfigurableSlotOption,
} from "@lib/types/configurable-slot"
import { parseBikeDetails, weightText } from "@lib/util/bike-details"
import { getProductPrice } from "@lib/util/get-product-price"
import { convertToLocale } from "@lib/util/money"
import { optionAvailability, optionSurcharges } from "@lib/util/variant-selection"
import { HttpTypes } from "@medusajs/types"
import { useProductOptionsContext } from "@modules/products/components/product-options-context"
import ColorSwatchSelect from "@modules/products/components/product-actions/color-swatch-select"
import ConfigurableSlotSelect from "@modules/products/components/product-actions/configurable-slot-select"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import {
  isColorOption,
  isSizeOption,
  sortOptions,
} from "@modules/products/components/product-actions/option-title"
import { useParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import PriceNote from "@modules/products/components/price-note"
import MobileActions from "./mobile-actions"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  disabled?: boolean
  /** The Laufradsatz slot(s), if this product has any (PLAN.md Task 13 §2-3). */
  configurableSlots?: ResolvedConfigurableSlot[]
}

export default function ProductActions({
  product,
  disabled,
  configurableSlots = [],
}: ProductActionsProps) {
  // Shared with `BikeOneGallery` via `ProductOptionsProvider` (see
  // `templates/index.tsx`) so selecting a color also updates the gallery
  // caption, instead of each component holding its own selection state.
  const { options, setOptionValue, matchingVariants, selectedVariant } =
    useProductOptionsContext()
  // After a click on "Größe wählen": focus the size row and say why nothing happened.
  const [selectionHint, setSelectionHint] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const countryCode = useParams().countryCode as string

  // Laufradsatz-style slot selections: slot title -> selected product id.
  // Lives here (not in `ProductOptionsProvider`) because it drives price
  // and cart line items, not the gallery — the gallery keeps showing the
  // base-color photo regardless of the wheelset choice (PLAN.md Task 13,
  // "gap surfaced by the real assets").
  const [slotSelections, setSlotSelections] = useState<Record<string, string>>(
    {}
  )

  // Preselect each slot's default option so price/CTA are correct before
  // the shopper touches the slot selector.
  useEffect(() => {
    if (!configurableSlots.length) return
    setSlotSelections((prev) => {
      let changed = false
      const next = { ...prev }
      for (const slot of configurableSlots) {
        if (!next[slot.slot]) {
          const defaultOption = slot.options.find((o) => o.isDefault)
          if (defaultOption) {
            next[slot.slot] = defaultOption.productId
            changed = true
          }
        }
      }
      return changed ? next : prev
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configurableSlots])

  const sortedOptions = useMemo(
    () => sortOptions(product.options ?? []),
    [product.options]
  )
  // The first option still to choose (in practice the size), if any.
  const missingOption = sortedOptions.find((o) => options[o.id] === undefined)

  // check if the selected variant is in stock
  const inStock = useMemo(() => {
    // If we don't manage inventory, we can always add to cart
    if (selectedVariant && !selectedVariant.manage_inventory) {
      return true
    }

    // If we allow back orders on the variant, we can add to cart
    if (selectedVariant?.allow_backorder) {
      return true
    }

    // If there is inventory available, we can add to cart
    if (
      selectedVariant?.manage_inventory &&
      (selectedVariant?.inventory_quantity || 0) > 0
    ) {
      return true
    }

    // Otherwise, we can't add to cart
    return false
  }, [selectedVariant])

  const actionsRef = useRef<HTMLDivElement>(null)

  const inView = useIntersection(actionsRef, "0px")

  // The non-default slot selections, resolved against each slot's real
  // options — what actually needs its own cart line item (PLAN.md Task 13
  // §3: the default/Miche choice is already included in the base price
  // and gets no separate line item).
  const nonDefaultSlotSelections = useMemo(() => {
    return configurableSlots
      .map((slot) => {
        const defaultOption = slot.options.find((o) => o.isDefault)
        const selectedId = slotSelections[slot.slot] ?? defaultOption?.productId
        const selectedOption = slot.options.find(
          (o) => o.productId === selectedId
        )
        if (!selectedOption || selectedOption.isDefault) return null
        return { slot: slot.slot, option: selectedOption }
      })
      .filter(
        (s): s is { slot: string; option: ResolvedConfigurableSlotOption } =>
          s !== null
      )
  }, [configurableSlots, slotSelections])

  // Computed live from each slot's real component prices — never a stored
  // delta, so a future cheaper option correctly reduces the total with no
  // special-cased logic (PLAN.md Task 13 §2).
  const slotPriceDelta = useMemo(() => {
    return configurableSlots.reduce((sum, slot) => {
      const defaultOption = slot.options.find((o) => o.isDefault)
      const selectedId = slotSelections[slot.slot] ?? defaultOption?.productId
      const selectedOption = slot.options.find(
        (o) => o.productId === selectedId
      )
      if (!selectedOption || !defaultOption) return sum
      return sum + ((selectedOption.price ?? 0) - (defaultOption.price ?? 0))
    }, 0)
  }, [configurableSlots, slotSelections])

  // add the selected variant to the cart
  const handleAddToCart = async () => {
    if (!selectedVariant?.id) return null

    setIsAdding(true)

    try {
      // A shared build id only makes sense once there's a second line item
      // to group with the base one (PLAN.md Task 13 §3) — the default
      // (Miche) case stays a single, unmarked line item.
      const buildId = nonDefaultSlotSelections.length
        ? crypto.randomUUID()
        : undefined

      // The slot's real, separately-stocked component (e.g. the Zipp
      // wheelset) goes in *first* and is awaited before the base item: if
      // it's out of stock, this throws and nothing is added at all,
      // rather than leaving an orphaned, build-id-tagged base line item
      // with no matching upgrade line item in the cart.
      for (const { slot, option } of nonDefaultSlotSelections) {
        await addToCart({
          variantId: option.variantId,
          quantity: 1,
          countryCode,
          metadata: { build_id: buildId, build_slot: slot },
        })
      }

      await addToCart({
        variantId: selectedVariant.id,
        quantity: 1,
        countryCode,
        metadata: buildId ? { build_id: buildId } : undefined,
      })

      toast.success("Zum Warenkorb hinzugefügt")
    } catch {
      // Most likely cause today: the selected Laufradsatz option is a real,
      // separately-stocked product that's out of stock (PLAN.md Task 13
      // §2) — the backend rejects the line item and nothing partial is
      // left in the cart (see the ordering above).
      toast.error(
        "Konnte nicht zum Warenkorb hinzugefügt werden — vermutlich ist eine der gewählten Komponenten nicht auf Lager."
      )
    } finally {
      setIsAdding(false)
    }
  }

  const { variantPrice, cheapestPrice } = getProductPrice({
    product,
    variantId: selectedVariant?.id,
  })
  // Without a complete selection: the prices of the variants matching what is chosen
  // so far (the size open); "ab" only when they differ.
  const partial = useMemo(() => {
    const priced = matchingVariants.filter((v) => v.calculated_price)
    const amounts = priced.map((v) => v.calculated_price!.calculated_amount ?? 0)
    if (!priced.length) return null
    const cheapest = priced[amounts.indexOf(Math.min(...amounts))]
    return {
      price: getProductPrice({ product, variantId: cheapest.id }).variantPrice,
      from: Math.max(...amounts) > Math.min(...amounts),
    }
  }, [product, matchingVariants])
  const activePrice = selectedVariant
    ? variantPrice
    : partial?.price ?? cheapestPrice
  const showFrom = !selectedVariant && (partial ? partial.from : true)

  // The running total shown under the title and in the mobile bar: the selected variant's
  // price plus the live-computed slot delta, so switching Laufradsatz
  // options updates it immediately.
  const totalPrice =
    activePrice?.calculated_price_number != null && activePrice.currency_code
      ? convertToLocale({
          amount: activePrice.calculated_price_number + slotPriceDelta,
          currency_code: activePrice.currency_code,
        })
      : activePrice?.calculated_price
  const priceLabel = totalPrice ? `${showFrom ? "ab " : ""}${totalPrice}` : undefined

  // "Carbon · ca. 7,4 kg": material, and the weight of the selected variant, else the lightest match.
  const specLine = [
    product.material,
    weightText((selectedVariant ? [selectedVariant] : matchingVariants).map((v) => v.weight)),
  ]
    .filter(Boolean)
    .join(" · ")

  // "Passt bei etwa 170-178 cm Körpergröße" under the sizes, from the manufacturer data.
  const details = useMemo(() => parseBikeDetails(product.metadata?.details), [product.metadata])
  const sizeOption = sortedOptions.find((o) => isSizeOption(o.title))
  const riderHeight = sizeOption
    ? details?.geometry?.rider_height_cm?.[options[sizeOption.id] ?? ""]
    : undefined
  const fitNote = riderHeight ? (
    <p className="m-0 text-bo-2 text-bo-ink-muted" data-testid="size-fit-note">
      Passt bei etwa {riderHeight} cm Körpergröße
      {details?.source.example ? " (Beispieldaten)" : ""}.{" "}
      <a href="#geometrie" className="link">
        Geometrie ansehen
      </a>
    </p>
  ) : undefined

  const currencyCode = activePrice?.currency_code
  // "+ 1.000 €" per option value, from the real variant prices under the current selections.
  const surcharges = useMemo(() => {
    const result: Record<string, Record<string, string>> = {}
    if (!currencyCode) return result
    const amounts = optionSurcharges(product.variants ?? [], product.options ?? [], options)
    for (const [optionId, values] of Object.entries(amounts)) {
      result[optionId] = Object.fromEntries(
        Object.entries(values).map(([value, amount]) => [
          value,
          `+ ${convertToLocale({
            amount,
            currency_code: currencyCode,
            // whole euros without cents, like configurable-slot-select; never round a cent surcharge away
            maximumFractionDigits: Number.isInteger(amount) ? 0 : undefined,
          })}`,
        ])
      )
    }
    return result
  }, [product.variants, product.options, options, currencyCode])

  // "ausverkauft" / "nicht verfügbar" per option value under the other current selections.
  const availability = useMemo(
    () => optionAvailability(product.variants ?? [], product.options ?? [], options),
    [product.variants, product.options, options]
  )

  const showHint = selectionHint && !!missingOption
  const ctaDisabled =
    !!disabled || isAdding || (!missingOption && (!selectedVariant || !inStock))

  const ctaLabel = missingOption
    ? `${missingOption.title} wählen`
    : !selectedVariant
    ? "Nicht verfügbar"
    : !inStock
    ? "Ausverkauft"
    : isAdding
    ? "Wird hinzugefügt …"
    : "In den Warenkorb"

  const onCta = () => {
    if (missingOption) {
      setSelectionHint(true)
      document
        .querySelector<HTMLButtonElement>(`#option-${missingOption.id} button`)
        ?.focus()
      return
    }
    handleAddToCart()
  }

  return (
    <>
      <div className="flex flex-col gap-y-4" ref={actionsRef}>
        {totalPrice && (
          <div className="-mt-1 mb-1">
            <p
              className="m-0 font-sans text-bo-11 font-bold leading-tight tabular-nums text-bo-ink"
              data-testid="product-price"
              aria-live="polite"
            >
              {priceLabel}
            </p>
            <PriceNote href="#versand" className="mt-1" />
            {specLine && (
              <p className="m-0 mt-1 text-bo-2 tabular-nums text-bo-ink-muted" data-testid="product-spec-line">
                {specLine}
              </p>
            )}
          </div>
        )}

        {(product.variants?.length ?? 0) > 1 && (
          <div className="flex flex-col gap-y-4">
            {sortedOptions.map((option) => {
              const props = {
                option,
                current: options[option.id],
                updateOption: setOptionValue,
                title: option.title ?? "",
                surcharges: surcharges[option.id],
                disabled: !!disabled || isAdding,
              }
              return (
                <div key={option.id} id={`option-${option.id}`}>
                  {isColorOption(option.title) ? (
                    <ColorSwatchSelect {...props} data-testid="product-options-color" />
                  ) : (
                    <OptionSelect
                      {...props}
                      availability={availability[option.id]}
                      hint={
                        showHint && missingOption?.id === option.id
                          ? `Bitte wähle eine ${option.title}.`
                          : undefined
                      }
                      note={option.id === sizeOption?.id ? fitNote : undefined}
                      data-testid="product-options"
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}

        {configurableSlots.length > 0 && (
          <div className="flex flex-col gap-y-4">
            {configurableSlots.map((slot) => (
              <ConfigurableSlotSelect
                key={slot.slot}
                slot={slot}
                selectedProductId={
                  slotSelections[slot.slot] ??
                  slot.options.find((o) => o.isDefault)?.productId
                }
                onSelect={(productId) =>
                  setSlotSelections((prev) => ({
                    ...prev,
                    [slot.slot]: productId,
                  }))
                }
                disabled={!!disabled || isAdding}
                data-testid="configurable-slot-select"
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onCta}
          disabled={ctaDisabled}
          data-testid="add-product-button"
          className="btn w-full"
        >
          {ctaLabel}
        </button>
        <MobileActions
          product={product}
          updateOptions={setOptionValue}
          options={options}
          sortedOptions={sortedOptions}
          ctaLabel={ctaLabel}
          ctaDisabled={ctaDisabled}
          needsSelection={!!missingOption}
          handleAddToCart={handleAddToCart}
          show={!inView}
          optionsDisabled={!!disabled || isAdding}
          price={priceLabel}
          surcharges={surcharges}
          availability={availability}
        />
      </div>
    </>
  )
}
