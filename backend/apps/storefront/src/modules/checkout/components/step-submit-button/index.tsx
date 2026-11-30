"use client"

import { clx } from "@modules/common/components/ui"
import React from "react"
import { useFormStatus } from "react-dom"

/**
 * Primary CTA for a checkout step's own <form> (currently just Addresses).
 * A local component rather than the shared `checkout/components/submit-button`
 * — that one also backs the account module's forms, and restyling it here
 * would change login/register/address-book pages too.
 */
const StepSubmitButton = ({
  children,
  className,
  "data-testid": dataTestId,
}: {
  children: React.ReactNode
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
        "btn w-full",
        className
      )}
    >
      {pending ? "…" : children}
    </button>
  )
}

export default StepSubmitButton
