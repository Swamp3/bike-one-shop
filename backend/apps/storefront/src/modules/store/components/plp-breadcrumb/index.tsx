import LocalizedClientLink from "@modules/common/components/localized-client-link"

export type Crumb = { label: string; href?: string }

const PlpBreadcrumb = ({ items }: { items: Crumb[] }) => {
  return (
    <nav
      aria-label="Brotkrumen"
      className="px-4 pt-2.5 text-bo-2 text-bo-ink-muted md:px-6"
    >
      <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && (
              <span aria-hidden="true" className="text-bo-ink-faint">
                /
              </span>
            )}
            {item.href ? (
              <LocalizedClientLink
                href={item.href}
                className="hover:text-bo-accent-strong hover:underline touch:inline-flex touch:min-h-11 touch:items-center"
              >
                {item.label}
              </LocalizedClientLink>
            ) : (
              <span aria-current="page" className="font-semibold text-bo-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export default PlpBreadcrumb
