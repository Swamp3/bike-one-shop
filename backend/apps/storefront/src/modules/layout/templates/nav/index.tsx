import { Suspense } from "react"

import { listCategories } from "@lib/data/categories"
import { WEBSITE_URL } from "@lib/data/legal-links"
import { visibleTopLevel } from "@lib/util/category-tree"
import CartButton from "@modules/layout/components/cart-button"
import CategoryBarLink from "@modules/layout/components/category-bar-link"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import MobileMenu from "@modules/layout/components/mobile-menu"
import NavSearch from "@modules/layout/components/nav-search"
import StorePicker from "@modules/layout/components/store-picker"

// The website menu's link: Display 700 --text-4, current page with a 3px --accent bar under it (44px row).
const CATEGORY_LINK =
  "flex min-h-11 items-center whitespace-nowrap font-heading text-bo-4 font-bold leading-tight hover:shadow-[inset_0_-3px_0_var(--header-line-strong)] aria-[current=page]:shadow-[inset_0_-3px_0_var(--accent)]"

export default async function Nav() {
  const categories = await listCategories().catch(() => null)
  const topLevelCategories = categories ? visibleTopLevel(categories) : null

  return (
    <div className="sticky top-0 inset-x-0 z-50" data-print-chrome>
      <header className="dark border-b border-bo-header-line bg-bo-header text-bo-header-text">
        <div className="site-container relative flex h-bo-header-h items-center gap-2.5 md:gap-4">
          <LocalizedClientLink
            href="/"
            className="flex min-h-12 shrink-0 items-center leading-none"
            data-testid="nav-store-link"
          >
            <img
              src="/images/logo/bikeone-logo-white.svg"
              alt="BikeOne"
              width={1683}
              height={269}
              className="h-5 w-auto md:h-7"
            />
          </LocalizedClientLink>
          <div className="ml-auto flex items-center justify-end gap-1.5 md:min-w-0 md:flex-1 md:gap-2">
            {/* Desktop only: the way to the website (services, booking); the logo stays the shop home. */}
            <a
              href={`${WEBSITE_URL}/`}
              data-website-link
              className="hidden min-h-11 shrink-0 items-center whitespace-nowrap px-1 text-bo-3 font-semibold text-bo-header-text hover:underline md:inline-flex"
            >
              Service &amp; Termine
            </a>
            {/* Desktop only: search bar sits in the right-hand cluster, left of the icons. */}
            <div className="hidden min-w-0 max-w-[360px] flex-1 md:block">
              <NavSearch variant="bar" />
            </div>
            <NavSearch variant="icon" />
            <StorePicker variant="compact" />
            <StorePicker variant="mobile" />
            <LocalizedClientLink
              href="/account"
              aria-label="Mein Konto"
              title="Mein Konto"
              className="hidden h-11 w-11 shrink-0 items-center justify-center rounded border border-bo-header-line-strong text-bo-header-text hover:bg-bo-header-hover md:flex"
              data-testid="nav-account-link"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
            </LocalizedClientLink>
            <Suspense
              fallback={
                <LocalizedClientLink
                  href="/cart"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-bo-header-line-strong text-bo-header-text hover:bg-bo-header-hover"
                >
                  0
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>
            {/* Mobile only: the menu button sits at the right end like the website's, so the logo starts at the container edge. */}
            <MobileMenu categories={topLevelCategories ?? null} />
          </div>
        </div>
      </header>

      {topLevelCategories && topLevelCategories.length > 0 && (
        <nav
          aria-label="Kategorien"
          className="dark hidden border-b border-bo-header-line bg-bo-header text-bo-header-text md:block"
        >
          {/* Desktop has room for every subcategory, so each top-level group lists its children inline instead of a hover dropdown. */}
          <ul className="site-container flex list-none flex-wrap items-center">
            {topLevelCategories.map((c, i) => (
              <li key={c.id} className="flex items-center">
                {i > 0 && (
                  <span
                    aria-hidden="true"
                    className="mx-5 h-4 w-px bg-bo-header-line-strong"
                  />
                )}
                <ul className="m-0 flex list-none items-center gap-0 p-0">
                  <li>
                    <CategoryBarLink
                      href={`/categories/${c.handle}`}
                      className={`${CATEGORY_LINK} text-bo-header-text`}
                    >
                      {c.name}
                    </CategoryBarLink>
                  </li>
                  {c.category_children.map((child) => (
                    <li key={child.id} className="ml-6">
                      <CategoryBarLink
                        href={`/categories/${child.handle}`}
                        className={`${CATEGORY_LINK} text-bo-header-muted hover:text-bo-header-text aria-[current=page]:text-bo-header-text`}
                      >
                        {child.name}
                      </CategoryBarLink>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  )
}
