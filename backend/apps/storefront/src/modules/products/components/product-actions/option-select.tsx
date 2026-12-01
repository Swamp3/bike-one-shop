import type { ValueAvailability } from "@lib/util/variant-selection"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@modules/common/components/ui"
import React from "react"
import { sortValues } from "./option-title"

const AVAILABILITY_TEXT: Record<ValueAvailability, string> = {
  soldout: "ausverkauft",
  unavailable: "nicht verfügbar",
}

type OptionSelectProps = {
  option: HttpTypes.StoreProductOption
  current: string | undefined
  updateOption: (title: string, value: string) => void
  title: string
  disabled: boolean
  /** Formatted surcharge per value ("+ 1.000 €"); values without one show none. */
  surcharges?: Record<string, string>
  /** Values that are sold out or do not exist with the other selections (still selectable). */
  availability?: Record<string, ValueAvailability>
  /** Why the cart button did nothing ("Bitte wähle eine Größe."), announced as status. */
  hint?: string
  /** Shown under the buttons (fit note of the selected size). */
  note?: React.ReactNode
  "data-testid"?: string
}

const OptionSelect: React.FC<OptionSelectProps> = ({
  option,
  current,
  updateOption,
  title,
  "data-testid": dataTestId,
  disabled,
  surcharges,
  availability,
  hint,
  note,
}) => {
  const filteredOptions = sortValues(option.values ?? []).map((v) => v.value)

  return (
    <div className="flex flex-col gap-y-2.5">
      <span className="font-heading text-bo-base font-bold uppercase tracking-wide">
        {title}
      </span>
      <div>
      <div className="flex flex-wrap gap-2" data-testid={dataTestId}>
        {filteredOptions.map((v) => {
          const isSelected = v === current
          // One second line at most: availability before the surcharge.
          const state = availability?.[v]
          const second = state ? AVAILABILITY_TEXT[state] : surcharges?.[v]
          return (
            <button
              type="button"
              onClick={() => updateOption(option.id, v)}
              key={v}
              aria-pressed={isSelected}
              className={clx(
                "flex min-h-11 min-w-16 flex-col items-center justify-center rounded border-[1.5px] px-3 py-2 text-center tabular-nums text-bo-2 font-semibold leading-snug transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                isSelected
                  ? "border-bo-accent bg-[color-mix(in_srgb,var(--bo-accent)_10%,var(--bo-surface))] text-bo-accent-strong"
                  : "border-bo-line bg-bo-surface text-bo-ink hover:border-bo-line-strong"
              )}
              disabled={disabled}
              data-testid="option-button"
            >
              {v}
              {second && (
                <span
                  className={clx(
                    "text-bo-1 tabular-nums",
                    !isSelected && "text-bo-ink-muted"
                  )}
                >
                  {!state && <span className="sr-only">Aufpreis </span>}
                  {second}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {/* Always rendered (empty, no height) so the hint is announced when it appears. */}
      <p
        role="status"
        className={clx(
          "m-0 flex items-center gap-1.5 text-bo-2 font-semibold text-bo-accent-strong",
          hint && "mt-2.5"
        )}
      >
        {hint && (
          <>
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path d="M10 1.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm-.9 4.2h1.8v5.6H9.1V5.7Zm.9 9a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z" />
            </svg>
            {hint}
          </>
        )}
      </p>
      </div>
      {note}
    </div>
  )
}

export default OptionSelect
