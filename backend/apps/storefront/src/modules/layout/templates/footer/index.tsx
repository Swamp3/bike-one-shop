import { listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { visibleTopLevel } from "@lib/util/category-tree"
import { COMPANY } from "@lib/data/company"
import {
  DATENSCHUTZ_URL,
  IMPRESSUM_URL,
  WEBSITE_URL,
} from "@lib/data/legal-links"
import { hoursLine, specialLines, STORES } from "@lib/data/stores"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import NewsletterForm from "@modules/layout/components/newsletter-form"

// Footer link on the dark chrome, as on the website: --header-text, hover --header-muted, a 44px row on touch.
const LINK =
  "text-bo-header-text hover:text-bo-header-muted touch:flex touch:min-h-11 touch:items-center"

export default async function Footer() {
  const [{ collections }, categories] = await Promise.all([
    listCollections({ fields: "id,handle,title" }),
    listCategories().catch(() => null),
  ])
  const topLevelCategories = categories ? visibleTopLevel(categories) : null

  return (
    <footer
      className="dark mt-5 bg-bo-header text-bo-header-text"
      data-print-chrome
    >
      {/* Hidden until a provider and double opt-in exist. */}
      {process.env.NEXT_PUBLIC_NEWSLETTER_ENABLED === "true" && (
        <div className="border-b border-bo-header-line bg-bo-header-surface px-4 py-6 md:flex md:items-center md:gap-10 md:px-6 md:py-8">
          <div>
            <h2 className="mb-1 text-bo-8">
              Neuigkeiten, bevor sie im Laden stehen
            </h2>
            <p className="mb-3.5 max-w-[30em] text-bo-base text-bo-header-muted md:mb-0">
              Neue Modelle, Werkstatt-Termine und Filial-Events — max. zweimal
              im Monat, jederzeit abbestellbar.
            </p>
          </div>
          <div className="md:w-full md:max-w-[420px] md:shrink-0">
            <NewsletterForm />
          </div>
        </div>
      )}

      <div className="site-container grid grid-cols-1 gap-x-6 gap-y-8 pt-bo-7 sm:grid-cols-2 small:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <h2 className="col-title">
            Standorte
          </h2>
          {STORES.map((s) => {
            const special = specialLines(s)
            return (
              <div
                key={s.id}
                className="mb-bo-5 last:mb-0"
              >
                <h3 className="mb-bo-2 text-bo-7">{s.name}</h3>
                {s.address}
                <br />
                <span className="tabular-nums text-bo-header-muted">
                  {hoursLine(s)}
                </span>
                <br />
                {s.phone} · {s.email}
                {special.length > 0 && (
                  <span className="mt-1 block text-bo-header-muted">
                    <span className="block font-semibold">
                      Abweichende Öffnungszeiten
                    </span>
                    {special.map((line) => (
                      <span key={line} className="block tabular-nums">
                        {line}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            )
          })}
        </div>

        <div>
          <h2 className="col-title">
            {collections.length ? "Marken" : "Service"}
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 touch:gap-0">
            {collections.length ? (
              collections.map((c) => (
                <li key={c.id}>
                  <LocalizedClientLink
                    href={`/collections/${c.handle}`}
                    className={LINK}
                  >
                    {c.title}
                  </LocalizedClientLink>
                </li>
              ))
            ) : (
              <li>
                Bikefitting-Termin
              </li>
            )}
          </ul>
        </div>

        <div>
          <h2 className="col-title">
            Kategorien
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 touch:gap-0">
            {/* Subcategories (Rennräder, Gravelbikes, ...) are the useful links; a top-level category without any stands for itself. */}
            {topLevelCategories
              ?.flatMap((c) =>
                c.category_children.length ? c.category_children : [c]
              )
              .map((c) => (
                <li key={c.id}>
                  <LocalizedClientLink
                    href={`/categories/${c.handle}`}
                    className={LINK}
                  >
                    {c.name}
                  </LocalizedClientLink>
                </li>
              ))}
          </ul>
        </div>

        <div>
          <h2 className="col-title">
            Rechtliches
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 touch:gap-0">
            <li>
              <a
                href={IMPRESSUM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK}
              >
                Impressum
              </a>
            </li>
            <li>
              <LocalizedClientLink
                href="/agb"
                className={LINK}
              >
                AGB
              </LocalizedClientLink>
            </li>
            <li>
              <a
                href={DATENSCHUTZ_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK}
              >
                Datenschutz
              </a>
            </li>
            <li>
              <LocalizedClientLink
                href="/widerrufsrecht"
                className={LINK}
              >
                Widerrufsrecht
              </LocalizedClientLink>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-bo-6 flex flex-wrap items-center gap-x-4 gap-y-2 site-container border-t border-bo-header-line py-4 text-bo-2 text-bo-header-muted">
        <span className="tabular-nums">
          © {new Date().getFullYear()} {COMPANY.name}
        </span>
        <span>{STORES.map((s) => s.name).join(" · ")}</span>
        <a
          href={`${WEBSITE_URL}/`}
          data-website-link
          className="inline-flex min-h-11 items-center text-bo-header-text hover:text-bo-header-muted"
        >
          {new URL(WEBSITE_URL).host}
        </a>
      </div>
    </footer>
  )
}
