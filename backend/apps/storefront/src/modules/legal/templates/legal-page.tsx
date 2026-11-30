import PlpBreadcrumb from "@modules/store/components/plp-breadcrumb"

/** Shared frame for text pages (AGB, Widerrufsbelehrung, Kontakt): breadcrumb, title, readable prose. */
export default function LegalPage({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children: React.ReactNode
}) {
  return (
    <div className="content-page pb-16">
      <PlpBreadcrumb items={[{ label: "Start", href: "/" }, { label: title }]} />
      <div className="px-4 pt-3.5 md:px-6">
        <h1 className="m-0">
          {title}
        </h1>
        {intro && (
          <p className="mt-1.5 max-w-[39em] text-bo-7 text-bo-ink-muted">
            {intro}
          </p>
        )}
        <div className="mt-6 max-w-[46rem] [overflow-wrap:anywhere] [&_a]:text-bo-accent-strong [&_a]:underline [&_a]:underline-offset-[0.15em] [&_a:hover]:text-bo-accent-strong-hover [&_h2]:mb-bo-3 [&_h2]:mt-bo-6 [&_h2]:text-bo-10 [&_li]:mb-bo-1 [&_ol]:mb-bo-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-bo-4 [&_ul]:mb-bo-4 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </div>
    </div>
  )
}
