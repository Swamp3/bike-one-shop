"use client"

export type SortOptions = "price_asc" | "price_desc" | "created_at"

type SortProductsProps = {
  sortBy: SortOptions
  setQueryParams: (name: string, value: string) => void
  "data-testid"?: string
}

const sortOptions: { value: SortOptions; label: string }[] = [
  { value: "created_at", label: "Neuheiten" },
  { value: "price_asc", label: "Preis aufsteigend" },
  { value: "price_desc", label: "Preis absteigend" },
]

const SortProducts = ({
  "data-testid": dataTestId,
  sortBy,
  setQueryParams,
}: SortProductsProps) => {
  return (
    <div className="flex min-w-0 items-center gap-2 text-bo-base text-bo-ink-muted">
      <label htmlFor="sortSelect" className="sr-only sm:not-sr-only">
        Sortieren:
      </label>
      <select
        id="sortSelect"
        data-testid={dataTestId}
        value={sortBy}
        onChange={(e) => setQueryParams("sortBy", e.target.value)}
        className="min-h-11 min-w-0 max-w-full cursor-pointer rounded border border-bo-line-strong bg-bo-surface px-2.5 py-2 text-bo-base text-bo-ink"
      >
        {sortOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default SortProducts
