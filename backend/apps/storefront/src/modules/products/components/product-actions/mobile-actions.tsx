import { Dialog, Transition } from "@headlessui/react"
import { clx } from "@modules/common/components/ui"
import React, { Fragment } from "react"

import useToggleState from "@lib/hooks/use-toggle-state"
import ChevronDown from "@modules/common/icons/chevron-down"
import X from "@modules/common/icons/x"

import type { ValueAvailability } from "@lib/util/variant-selection"
import ColorSwatchSelect from "./color-swatch-select"
import OptionSelect from "./option-select"
import PriceNote from "@modules/products/components/price-note"
import { isColorOption } from "./option-title"
import { HttpTypes } from "@medusajs/types"
import { isSimpleProduct } from "@lib/util/product"

type MobileActionsProps = {
  product: HttpTypes.StoreProduct
  options: Record<string, string | undefined>
  /** `product.options` in display order (see `sortOptions`). */
  sortedOptions: HttpTypes.StoreProductOption[]
  updateOptions: (title: string, value: string) => void
  /** Same label and state as the cart button in the buy box. */
  ctaLabel: string
  ctaDisabled: boolean
  /** An option (the size) is still open: the cart button opens the selection dialog. */
  needsSelection: boolean
  handleAddToCart: () => void
  show: boolean
  optionsDisabled: boolean
  /** Formatted price as in the buy box ("ab " while the selection is incomplete and prices differ). */
  price?: string
  /** Formatted surcharge per option id and value (see ProductActions). */
  surcharges?: Record<string, Record<string, string>>
  availability?: Record<string, Record<string, ValueAvailability>>
}

const MobileActions: React.FC<MobileActionsProps> = ({
  product,
  options,
  sortedOptions,
  updateOptions,
  ctaLabel,
  ctaDisabled,
  needsSelection,
  handleAddToCart,
  show,
  optionsDisabled,
  price,
  surcharges,
  availability,
}) => {
  const { state, open, close } = useToggleState()

  const isSimple = isSimpleProduct(product)

  return (
    <>
      <div
        className={clx("lg:hidden inset-x-0 bottom-0 fixed z-50", {
          "pointer-events-none": !show,
        })}
      >
        <Transition
          as={Fragment}
          show={show}
          enter="ease-in-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-300"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-y-3 border-t border-bo-line bg-bo-surface p-4 text-bo-ink"
            data-testid="mobile-actions"
          >
            <div className="w-full">
              <div className="flex w-full min-w-0 items-baseline justify-between gap-x-3 text-bo-base">
                <span data-testid="mobile-title" className="truncate font-semibold">
                  {product.title}
                </span>
                {price && (
                  <span className="shrink-0 font-bold tabular-nums">
                    {price}
                  </span>
                )}
              </div>
              <PriceNote href="#versand" className="mt-1 text-right" />
            </div>
            <div
              className={clx(
                "grid w-full gap-2.5",
                // The cart button keeps its label on one line; the selection button takes the rest.
                isSimple ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_auto]"
              )}
            >
              {!isSimple && (
                <button
                  type="button"
                  onClick={open}
                  data-testid="mobile-actions-button"
                  className="btn btn--ghost w-full px-bo-4"
                >
                  <div className="flex w-full min-w-0 items-center justify-between gap-2">
                    <span className="truncate">
                      {needsSelection
                        ? ctaLabel
                        : sortedOptions.map((o) => options[o.id]).join(" / ")}
                    </span>
                    <ChevronDown aria-hidden="true" />
                  </div>
                </button>
              )}
              <button
                type="button"
                onClick={needsSelection ? open : handleAddToCart}
                disabled={ctaDisabled}
                data-testid="mobile-cart-button"
                className="btn w-full whitespace-nowrap px-bo-4"
              >
                {ctaLabel}
              </button>
            </div>
          </div>
        </Transition>
      </div>
      <Transition appear show={state} as={Fragment}>
        <Dialog as="div" className="relative z-[75]" onClose={close}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-[var(--scrim-70)]" />
          </Transition.Child>

          <div className="fixed bottom-0 inset-x-0">
            <div className="flex min-h-full h-full items-center justify-center text-center">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0"
                enterTo="opacity-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100"
                leaveTo="opacity-0"
              >
                <Dialog.Panel
                  className="w-full h-full transform overflow-hidden text-left flex flex-col gap-y-3"
                  data-testid="mobile-actions-modal"
                >
                  <div className="w-full flex justify-end pr-6">
                    <button
                      type="button"
                      aria-label="Schließen"
                      onClick={close}
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-bo-surface text-bo-ink"
                      data-testid="close-modal-button"
                    >
                      <X />
                    </button>
                  </div>
                  <div className="bg-bo-surface px-6 py-12">
                    {(product.variants?.length ?? 0) > 1 && (
                      <div className="flex flex-col gap-y-6">
                        {sortedOptions.map((option) => {
                          const props = {
                            option,
                            current: options[option.id],
                            updateOption: updateOptions,
                            title: option.title ?? "",
                            surcharges: surcharges?.[option.id],
                            disabled: optionsDisabled,
                          }
                          return (
                            <div key={option.id}>
                              {isColorOption(option.title) ? (
                                <ColorSwatchSelect {...props} />
                              ) : (
                                <OptionSelect
                                  {...props}
                                  availability={availability?.[option.id]}
                                />
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </>
  )
}

export default MobileActions
