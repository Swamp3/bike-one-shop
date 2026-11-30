import { DATENSCHUTZ_URL, IMPRESSUM_URL } from "@lib/data/legal-links"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * Minimal checkout header, matching wireframes/warenkorb-checkout.html's
 * "fewer distractions from completing purchase" chrome — no category nav,
 * no search, no store picker. Just the logo, a security note and a way
 * back to the cart.
 */
// Link on the dark footer: --header-text, hover --header-muted, 44px on touch.
const LINK = "text-bo-header-text hover:text-bo-header-muted touch:inline-flex touch:min-h-11 touch:items-center"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen w-full bg-bo-bg">
      <header className="dark sticky top-0 z-40 border-b border-bo-header-line bg-bo-header text-bo-header-text">
        <div className="site-container flex h-bo-header-h items-center gap-3">
          <LocalizedClientLink
            href="/"
            className="flex min-h-12 shrink-0 items-center leading-none"
            data-testid="store-link"
          >
            <img
              src="/images/logo/bikeone-logo-white.svg"
              alt="BikeOne"
              width={1683}
              height={269}
              className="h-6 w-auto md:h-7"
            />
          </LocalizedClientLink>
          <span className="ml-4 hidden items-center gap-1.5 text-bo-2 text-bo-header-muted md:flex">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-3.5 w-3.5"
            >
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Sicher einkaufen — SSL-verschlüsselt
          </span>
          <LocalizedClientLink
            href="/cart"
            className="ml-auto flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded border-2 border-bo-header-line-strong px-3 text-bo-base font-bold text-bo-header-text hover:border-bo-header-text hover:bg-bo-header-hover"
            data-testid="back-to-cart-link"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
            <span className="hidden sm:inline">Zurück zum Warenkorb</span>
            <span className="sm:hidden">Zurück</span>
          </LocalizedClientLink>
        </div>
      </header>
      <div data-testid="checkout-container">{children}</div>
      <footer className="dark bg-bo-header text-bo-header-text">
        <nav
          aria-label="Rechtliches"
          className="site-container flex flex-wrap gap-x-5 gap-y-2 py-4 touch:gap-y-0"
        >
          <a
            href={IMPRESSUM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            Impressum
          </a>
          <a
            href={DATENSCHUTZ_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            Datenschutz
          </a>
          <LocalizedClientLink href="/agb" target="_blank" className={LINK}>
            AGB
          </LocalizedClientLink>
          <LocalizedClientLink href="/widerrufsrecht" target="_blank" className={LINK}>
            Widerrufsrecht
          </LocalizedClientLink>
          <LocalizedClientLink href="/kontakt" target="_blank" className={LINK}>
            Kontakt
          </LocalizedClientLink>
        </nav>
      </footer>
    </div>
  )
}
