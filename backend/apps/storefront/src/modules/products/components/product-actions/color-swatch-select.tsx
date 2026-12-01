import { HttpTypes } from "@medusajs/types"
import { clx } from "@modules/common/components/ui"
import React from "react"

import { swatchColor } from "@lib/util/color-swatches"
import { useProductOptionsContext } from "@modules/products/components/product-options-context"

type ColorSwatchSelectProps = {
  option: HttpTypes.StoreProductOption
  current: string | undefined
  updateOption: (title: string, value: string) => void
  title: string
  disabled: boolean
  /** Formatted surcharge per value ("+ 200 €"); values without one show none. */
  surcharges?: Record<string, string>
  "data-testid"?: string
}

/**
 * A distinct, widely-recognized swatch pattern for color options — small
 * circles instead of the text buttons used for Schaltung and Größe — while reusing
 * the exact same `updateOption` mechanism as `OptionSelect`, so selecting a
 * color updates the shared option-selection state (and, through it, the
 * gallery caption) the same way selecting a size does.
 */
const ColorSwatchSelect: React.FC<ColorSwatchSelectProps> = ({
  option,
  current,
  updateOption,
  title,
  "data-testid": dataTestId,
  disabled,
  surcharges,
}) => {
  const values = (option.values ?? []).map((v) => v.value)
  const { colorSwatches } = useProductOptionsContext()

  return (
    <div className="flex flex-col gap-y-2.5">
      <span className="font-heading text-bo-base font-bold uppercase tracking-wide">
        {title}
        {current && (
          <span className="ml-1.5 tabular-nums text-bo-1 font-normal normal-case text-bo-ink-muted">
            — {current}
            {surcharges?.[current] && `, ${surcharges[current]}`}
          </span>
        )}
      </span>
      <div className="flex flex-wrap gap-2.5" data-testid={dataTestId}>
        {values.map((v) => {
          const isSelected = v === current
          return (
            <button
              type="button"
              key={v}
              onClick={() => updateOption(option.id, v)}
              disabled={disabled}
              title={surcharges?.[v] ? `${v}, ${surcharges[v]}` : v}
              aria-label={surcharges?.[v] ? `${v}, Aufpreis ${surcharges[v]}` : v}
              aria-pressed={isSelected}
              data-testid="option-color-swatch"
              className={clx(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                isSelected
                  ? "border-bo-accent"
                  : "border-transparent hover:border-bo-line-strong"
              )}
            >
              <span
                className="h-full w-full rounded-full border border-black/10"
                style={{ backgroundColor: swatchColor(v, colorSwatches) }}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default ColorSwatchSelect
