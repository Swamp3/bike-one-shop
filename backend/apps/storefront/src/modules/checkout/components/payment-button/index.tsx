"use client"

import { isManual, isStripeLike, isSumUp } from "@lib/constants"
import { placeOrder } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@modules/common/components/ui"
import { useElements, useStripe } from "@stripe/react-stripe-js"
import { useParams } from "next/navigation"
import React, { useState } from "react"
import ErrorMessage from "../error-message"

type PaymentButtonProps = {
  cart: HttpTypes.StoreCart
  "data-testid": string
}

const primaryBtn =
  "w-full rounded border-[1.5px] border-bo-ink bg-bo-ink py-3.5 text-[15px] font-semibold text-bo-bg hover:border-bo-accent-strong hover:bg-bo-accent-strong hover:text-bo-accent-ink disabled:cursor-not-allowed disabled:border-bo-line disabled:bg-bo-surface-2 disabled:text-bo-ink-faint"

const PaymentButton: React.FC<PaymentButtonProps> = ({
  cart,
  "data-testid": dataTestId,
}) => {
  const notReady =
    !cart ||
    !cart.shipping_address ||
    !cart.billing_address ||
    !cart.email ||
    (cart.shipping_methods?.length ?? 0) < 1

  const paymentSession = cart.payment_collection?.payment_sessions?.[0]

  switch (true) {
    case isStripeLike(paymentSession?.provider_id):
      return (
        <StripePaymentButton
          notReady={notReady}
          cart={cart}
          data-testid={dataTestId}
        />
      )
    case isManual(paymentSession?.provider_id):
      return (
        <ManualTestPaymentButton notReady={notReady} data-testid={dataTestId} />
      )
    case isSumUp(paymentSession?.provider_id):
      return (
        <SumUpPaymentButton
          notReady={notReady}
          paymentSession={paymentSession}
          data-testid={dataTestId}
        />
      )
    default:
      return (
        <button type="button" disabled className={primaryBtn}>
          Zahlungsmethode wählen
        </button>
      )
  }
}

const StripePaymentButton = ({
  cart,
  notReady,
  "data-testid": dataTestId,
}: {
  cart: HttpTypes.StoreCart
  notReady: boolean
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onPaymentCompleted = async () => {
    await placeOrder()
      .catch((err) => {
        setErrorMessage(err.message)
      })
      .finally(() => {
        setSubmitting(false)
      })
  }

  const stripe = useStripe()
  const elements = useElements()
  const { countryCode } = useParams()

  const disabled = !stripe || !elements ? true : false

  const handlePayment = async () => {
    if (!stripe || !elements || !cart) {
      return
    }

    setSubmitting(true)

    await stripe
      .confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/api/payment-return?cart_id=${cart.id}&country_code=${countryCode}`,
          payment_method_data: {
            billing_details: {
              name:
                cart.billing_address?.first_name +
                " " +
                cart.billing_address?.last_name,
              address: {
                city: cart.billing_address?.city ?? undefined,
                country: cart.billing_address?.country_code ?? undefined,
                line1: cart.billing_address?.address_1 ?? undefined,
                line2: cart.billing_address?.address_2 ?? undefined,
                postal_code: cart.billing_address?.postal_code ?? undefined,
                state: cart.billing_address?.province ?? undefined,
              },
              email: cart.email,
              phone: cart.billing_address?.phone ?? undefined,
            },
          },
        },
        // Only leave the site when the selected method actually requires it, so
        // card payments still complete inline.
        redirect: "if_required",
      })
      .then(({ error, paymentIntent }) => {
        if (error) {
          const pi = error.payment_intent

          if (
            (pi && pi.status === "requires_capture") ||
            (pi && pi.status === "succeeded")
          ) {
            onPaymentCompleted()
            return
          }

          setErrorMessage(error.message || null)
          setSubmitting(false)
          return
        }

        if (
          paymentIntent.status === "requires_capture" ||
          paymentIntent.status === "succeeded"
        ) {
          onPaymentCompleted()
          return
        }

        setSubmitting(false)
      })
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled || notReady || submitting}
        onClick={handlePayment}
        data-testid={dataTestId}
        className={clx(primaryBtn)}
      >
        {submitting ? "Wird bestellt …" : "Zahlungspflichtig bestellen"}
      </button>
      <ErrorMessage
        error={errorMessage}
        data-testid="stripe-payment-error-message"
      />
    </>
  )
}

/**
 * The button that actually fires in this store today: `pp_system_default`
 * completes the cart without any real charge (see PLAN.md Task 5/10 — SumUp
 * is prepared but not activated). `placeOrder` is the same real
 * `sdk.store.cart.complete` call as before; it produces a genuine Medusa
 * order and redirects to the real order-confirmation page.
 */
const ManualTestPaymentButton = ({ notReady }: { notReady: boolean }) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onPaymentCompleted = async () => {
    await placeOrder()
      .catch((err) => {
        setErrorMessage(err.message)
      })
      .finally(() => {
        setSubmitting(false)
      })
  }

  const handlePayment = () => {
    setSubmitting(true)
    onPaymentCompleted()
  }

  return (
    <>
      <button
        type="button"
        disabled={notReady || submitting}
        onClick={handlePayment}
        data-testid="submit-order-button"
        className={clx(primaryBtn)}
      >
        {submitting ? "Wird bestellt …" : "Zahlungspflichtig bestellen"}
      </button>
      <ErrorMessage
        error={errorMessage}
        data-testid="manual-payment-error-message"
      />
    </>
  )
}

/**
 * SumUp hosted checkout has no inline form — "paying" means leaving the
 * site for SumUp's own checkout page. The order is only placed once SumUp
 * redirects back through /api/payment-return/sumup (see that route for the
 * actual authorization/capture check).
 */
const SumUpPaymentButton = ({
  notReady,
  paymentSession,
}: {
  notReady: boolean
  paymentSession?: HttpTypes.StorePaymentSession
  "data-testid"?: string
}) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const hostedCheckoutUrl = (
    paymentSession?.data as Record<string, unknown> | undefined
  )?.hosted_checkout_url as string | undefined

  const handlePayment = () => {
    if (!hostedCheckoutUrl) {
      setErrorMessage(
        "SumUp-Checkout konnte nicht gestartet werden. Bitte Zahlungsmethode erneut auswählen."
      )
      return
    }

    window.location.href = hostedCheckoutUrl
  }

  return (
    <>
      <button
        type="button"
        disabled={notReady || !hostedCheckoutUrl}
        onClick={handlePayment}
        data-testid="submit-order-button"
        className={clx(primaryBtn)}
      >
        Zahlungspflichtig bestellen
      </button>
      <p className="m-0 mt-2 text-center text-[12px] text-bo-ink-muted">
        Du wirst zur Zahlung zu SumUp weitergeleitet.
      </p>
      <ErrorMessage
        error={errorMessage}
        data-testid="sumup-payment-error-message"
      />
    </>
  )
}

export default PaymentButton
