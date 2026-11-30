import { cookies as nextCookies } from "next/headers"

import CartTotals from "@modules/common/components/cart-totals"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ConfirmationHero from "@modules/order/components/confirmation-hero"
import ConfirmationItems from "@modules/order/components/confirmation-items"
import ConfirmationShipping from "@modules/order/components/confirmation-shipping"
import OnboardingCta from "@modules/order/components/onboarding-cta"
import PaymentDetails from "@modules/order/components/payment-details"
import { HttpTypes } from "@medusajs/types"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
}

/**
 * Order-confirmation page, matching wireframes/warenkorb-checkout.html's
 * step 4 (`#stepConfirm`) — checkmark hero, order number, next-steps and a
 * return-policy note. Renders inside the (main) route group so it keeps the
 * real dark header/footer, unlike the minimal checkout chrome.
 */
export default async function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  const cookies = await nextCookies()
  const isOnboarding = cookies.get("_medusa_onboarding")?.value === "true"

  const itemCount = order.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0

  return (
    <div className="content-container max-w-[720px] py-8 md:py-12">
      {isOnboarding && <OnboardingCta orderId={order.id} />}

      <div
        className="flex flex-col gap-3"
        data-testid="order-complete-container"
      >
        <div className="rounded-xl border border-bo-line bg-bo-surface p-5">
          <ConfirmationHero order={order} />

          <ul className="m-0 mt-2 flex list-none flex-col gap-2.5 border-t border-bo-line p-0 pt-4 text-bo-base text-bo-ink-muted">
            <li className="flex gap-2.5">
              <CheckIcon />
              <span>
                Wir senden dir eine Bestellbestätigung an deine E-Mail-Adresse.
                Mit dieser E-Mail kommt der Vertrag zustande.
              </span>
            </li>
            <li className="flex gap-2.5">
              <CheckIcon />
              <span>
                Fragen zu deiner Bestellung? Schau in deine{" "}
                <LocalizedClientLink
                  href="/account/orders"
                  className="underline underline-offset-2 hover:text-bo-ink"
                >
                  Bestellübersicht
                </LocalizedClientLink>{" "}
                oder nimm{" "}
                <LocalizedClientLink
                  href="/kontakt"
                  className="underline underline-offset-2 hover:text-bo-ink"
                >
                  Kontakt
                </LocalizedClientLink>{" "}
                zu uns auf.
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-bo-line bg-bo-surface p-5">
          <h2 className="m-0 mb-3 font-heading text-bo-base font-semibold uppercase tracking-wide">
            Bestellübersicht
          </h2>
          <ConfirmationItems order={order} />
          <div className="mt-3 border-t border-bo-line pt-3">
            <CartTotals
              totals={{
                total: order.total,
                subtotal: order.subtotal,
                tax_total: order.tax_total,
                item_total: order.item_total,
                shipping_total: order.shipping_total,
                item_discount_total: order.item_discount_total,
                shipping_discount_total: order.shipping_discount_total,
                currency_code: order.currency_code,
              }}
              itemCount={itemCount}
            />
          </div>
        </div>

        <div className="rounded-xl border border-bo-line bg-bo-surface p-5">
          <h2 className="m-0 mb-3 font-heading text-bo-base font-semibold uppercase tracking-wide">
            Lieferung
          </h2>
          <ConfirmationShipping order={order} />
        </div>

        <div className="rounded-xl border border-bo-line bg-bo-surface p-5">
          <h2 className="m-0 mb-3 font-heading text-bo-base font-semibold uppercase tracking-wide">
            Zahlung
          </h2>
          <PaymentDetails order={order} />
        </div>

        <div className="rounded-xl border border-bo-line bg-bo-surface p-5">
          <h2 className="m-0 mb-2 font-heading text-bo-base font-semibold uppercase tracking-wide">
            Rückgabe &amp; Umtausch
          </h2>
          <p className="m-0 text-bo-base leading-relaxed text-bo-ink-muted">
            14 Tage Widerrufsrecht bei Online-Bestellungen. Alle Einzelheiten
            findest du in unserer{" "}
            <LocalizedClientLink
              href="/widerrufsrecht"
              className="underline underline-offset-2 hover:text-bo-ink"
            >
              Widerrufsbelehrung
            </LocalizedClientLink>
            .
          </p>
        </div>

        <LocalizedClientLink
          href="/store"
          className="block w-full rounded border-[1.5px] border-bo-line-strong py-3 text-center text-bo-base font-semibold hover:border-bo-ink"
        >
          Weiter einkaufen
        </LocalizedClientLink>
      </div>
    </div>
  )
}

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    className="mt-0.5 h-4 w-4 shrink-0 text-bo-accent-strong"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
)
