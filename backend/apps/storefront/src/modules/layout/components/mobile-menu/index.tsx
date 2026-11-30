"use client"

import { HttpTypes } from "@medusajs/types"
import { useEffect, useState } from "react"

import { WEBSITE_URL } from "@lib/data/legal-links"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type Props = {
  // Top-level categories from visibleTopLevel(), children already filtered to non-empty ones.
  categories: HttpTypes.StoreProductCategory[] | null
}

const MobileMenu = ({ categories }: Props) => {
  const [open, setOpen] = useState(false)

  // lock body scroll while the drawer is open
  useEffect(() => {
    if (open) {
      const previous = document.body.style.overflow
      document.body.style.overflow = "hidden"
      return () => {
        document.body.style.overflow = previous
      }
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        aria-label="Menü öffnen"
        onClick={() => setOpen(true)}
        className="flex md:hidden h-11 w-11 shrink-0 items-center justify-center rounded border border-bo-header-line-strong text-bo-header-text hover:bg-bo-header-hover"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-[18px] w-[18px]"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] bg-black/35"
          onClick={() => setOpen(false)}
        />
      )}

      {/* light panel inside the dark header (focus ring --focus); inert while closed, so its links are not tab stops off screen */}
      <div
        inert={!open}
        className={`light fixed inset-y-0 left-0 z-[61] flex w-[82%] max-w-[320px] flex-col bg-bo-surface text-bo-ink shadow-2xl transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-bo-header-line bg-bo-header px-4 py-3.5">
          <img
            src="/images/logo/bikeone-logo-white.svg"
            alt="BikeOne"
            width={1683}
            height={269}
            className="h-6 w-auto"
          />
          <button
            type="button"
            aria-label="Menü schließen"
            onClick={() => setOpen(false)}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded text-bo-header-text hover:bg-bo-header-hover"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <ul className="flex flex-col gap-0.5 p-2">
          <li>
            <a
              href={`${WEBSITE_URL}/`}
              data-website-link
              className="block rounded-lg px-2.5 py-3 text-bo-base font-semibold hover:bg-bo-surface-2"
            >
              Service &amp; Termine
            </a>
          </li>
          {categories?.map((c) =>
            c.category_children?.length ? (
              <li key={c.id}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-2.5 py-3 text-bo-base font-semibold hover:bg-bo-surface-2 [&::-webkit-details-marker]:hidden">
                    {c.name}
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-4 w-4 text-bo-ink-faint transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </summary>
                  <ul className="mb-1 flex flex-col gap-0.5 pl-3">
                    <li>
                      <LocalizedClientLink
                        href={`/categories/${c.handle}`}
                        onClick={() => setOpen(false)}
                        className="block rounded-lg px-2.5 py-2.5 text-bo-base hover:bg-bo-surface-2"
                      >
                        Alle {c.name}
                      </LocalizedClientLink>
                    </li>
                    {c.category_children.map((child) => (
                      <li key={child.id}>
                        <LocalizedClientLink
                          href={`/categories/${child.handle}`}
                          onClick={() => setOpen(false)}
                          className="block rounded-lg px-2.5 py-2.5 text-bo-base hover:bg-bo-surface-2"
                        >
                          {child.name}
                        </LocalizedClientLink>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ) : (
              <li key={c.id}>
                <LocalizedClientLink
                  href={`/categories/${c.handle}`}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2.5 py-3 text-bo-base font-semibold hover:bg-bo-surface-2"
                >
                  {c.name}
                </LocalizedClientLink>
              </li>
            )
          )}
          <li>
            <LocalizedClientLink
              href="/store"
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2.5 py-3 text-bo-base font-semibold hover:bg-bo-surface-2"
            >
              Alle Produkte
            </LocalizedClientLink>
          </li>
          <li>
            <LocalizedClientLink
              href="/account"
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2.5 py-3 text-bo-base font-semibold hover:bg-bo-surface-2"
            >
              Mein Konto
            </LocalizedClientLink>
          </li>
        </ul>
        <div className="mt-auto border-t border-bo-line p-4 text-xs text-bo-ink-faint">
          Werkstatt · Bikefitting · Filialen
        </div>
      </div>
    </>
  )
}

export default MobileMenu
