"use client"

import { clx } from "@modules/common/components/ui"
import React from "react"
import { useFormStatus } from "react-dom"

/**
 * Local `.btn-primary` / `.btn-secondary` from the wireframes, scoped to the
 * account module — a local component rather than the shared, generic
 * `checkout/components/submit-button` (deleted alongside this: it was only
 * ever used by these account forms, see PLAN.md Task 11).
 */
export const AccountSubmitButton = ({
  children,
  small,
  className,
  "data-testid": dataTestId,
}: {
  children: React.ReactNode
  small?: boolean
  className?: string
  "data-testid"?: string
}) => {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      data-testid={dataTestId}
      className={clx(
        "btn",
        small && "min-h-11 px-bo-4",
        className
      )}
    >
      {pending ? "…" : children}
    </button>
  )
}

export const AccountSecondaryButton = ({
  children,
  small,
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { small?: boolean }) => {
  return (
    <button
      type={type}
      className={clx(
        "btn btn--ghost",
        small && "min-h-11 px-bo-4",
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
