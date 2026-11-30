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

export default async function Footer() {
  const [{ collections }, categories] = await Promise.all([
    listCollections({ fields: "id,handle,title" }),
    listCategories().catch(() => null),
  ])
  const topLevelCategories = categories ? visibleTopLevel(categories) : null

  return (
    <footer className="mt-5 border-t border-bo-line bg-bo-surface" data-print-chrome>
      {/* Hidden until a provider and double opt-in exist. */}
      {process.env.NEXT_PUBLIC_NEWSLETTER_ENABLED === "true" && (
        <div className="border-b border-bo-line bg-bo-surface-2 px-4 py-6 md:flex md:items-center md:gap-10 md:px-6 md:py-8">
          <div>
            <h3 className="mb-1 font-heading text-lg font-semibold md:text-[19px]">
              Neuigkeiten, bevor sie im Laden stehen
            </h3>
            <p className="mb-3.5 max-w-[48ch] text-[13px] text-bo-ink-muted md:mb-0">
              Neue Modelle, Werkstatt-Termine und Filial-Events — max. zweimal
              im Monat, jederzeit abbestellbar.
            </p>
          </div>
          <div className="md:w-full md:max-w-[420px] md:shrink-0">
            <NewsletterForm />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 py-6 md:grid-cols-4 md:px-6 md:py-8">
        <div>
          <h4 className="mb-2.5 tabular-nums text-[11px] uppercase tracking-wide text-bo-ink-faint">
            Standorte
          </h4>
          {STORES.map((s) => {
            const special = specialLines(s)
            return (
              <div
                key={s.id}
                className="mb-2.5 text-[12.5px] leading-relaxed text-bo-ink-muted last:mb-0"
              >
                <b className="mb-0.5 block text-[13px] text-bo-ink">{s.name}</b>
                {s.address}
                <br />
                <span className="tabular-nums">{hoursLine(s)}</span>
                <br />
                {s.phone} · {s.email}
                {special.length > 0 && (
                  <span className="mt-1 block">
                    <span className="block font-semibold text-bo-ink">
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
          <h4 className="mb-2.5 tabular-nums text-[11px] uppercase tracking-wide text-bo-ink-faint">
            {collections.length ? "Marken" : "Service"}
          </h4>
          <ul className="flex flex-col gap-2">
            {collections.length ? (
              collections.map((c) => (
                <li key={c.id}>
                  <LocalizedClientLink
                    href={`/collections/${c.handle}`}
                    className="text-[13px] text-bo-ink-muted hover:text-bo-accent-strong hover:underline"
                  >
                    {c.title}
                  </LocalizedClientLink>
                </li>
              ))
            ) : (
              <li className="text-[13px] text-bo-ink-muted">
                Bikefitting-Termin
              </li>
            )}
          </ul>
        </div>

        <div>
          <h4 className="mb-2.5 tabular-nums text-[11px] uppercase tracking-wide text-bo-ink-faint">
            Kategorien
          </h4>
          <ul className="flex flex-col gap-2">
            {/* Subcategories (Rennräder, Gravelbikes, ...) are the useful links; a top-level category without any stands for itself. */}
            {topLevelCategories
              ?.flatMap((c) =>
                c.category_children.length ? c.category_children : [c]
              )
              .map((c) => (
                <li key={c.id}>
                  <LocalizedClientLink
                    href={`/categories/${c.handle}`}
                    className="text-[13px] text-bo-ink-muted hover:text-bo-accent-strong hover:underline"
                  >
                    {c.name}
                  </LocalizedClientLink>
                </li>
              ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-2.5 tabular-nums text-[11px] uppercase tracking-wide text-bo-ink-faint">
            Rechtliches
          </h4>
          <ul className="flex flex-col gap-2">
            <li>
              <a
                href={IMPRESSUM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] text-bo-ink-muted hover:text-bo-accent-strong hover:underline"
              >
                Impressum
              </a>
            </li>
            <li>
              <LocalizedClientLink
                href="/agb"
                className="text-[13px] text-bo-ink-muted hover:text-bo-accent-strong hover:underline"
              >
                AGB
              </LocalizedClientLink>
            </li>
            <li>
              <a
                href={DATENSCHUTZ_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] text-bo-ink-muted hover:text-bo-accent-strong hover:underline"
              >
                Datenschutz
              </a>
            </li>
            <li>
              <LocalizedClientLink
                href="/widerrufsrecht"
                className="text-[13px] text-bo-ink-muted hover:text-bo-accent-strong hover:underline"
              >
                Widerrufsrecht
              </LocalizedClientLink>
            </li>
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-bo-line px-4 py-4 text-[11.5px] text-bo-ink-faint md:px-6">
        <span className="tabular-nums">
          © {new Date().getFullYear()} {COMPANY.name}
        </span>
        <span>{STORES.map((s) => s.name).join(" · ")}</span>
        <a
          href={`${WEBSITE_URL}/`}
          data-website-link
          className="inline-flex min-h-11 items-center text-bo-ink-muted hover:text-bo-accent-strong hover:underline"
        >
          {new URL(WEBSITE_URL).host}
        </a>
      </div>
    </footer>
  )
}
