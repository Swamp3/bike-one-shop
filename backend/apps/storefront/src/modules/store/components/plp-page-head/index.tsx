const PlpPageHead = ({
  title,
  count,
}: {
  title: string
  count?: number
}) => {
  return (
    <div className="px-4 pb-1.5 pt-1.5 md:px-6">
      <h1 className="m-0 mb-1 font-heading text-bo-11 font-semibold md:text-bo-h2">
        {title}
      </h1>
      {count !== undefined && (
        <div className="tabular-nums text-bo-2 text-bo-ink-faint">
          {count} {count === 1 ? "Ergebnis" : "Ergebnisse"}
        </div>
      )}
    </div>
  )
}

export default PlpPageHead
