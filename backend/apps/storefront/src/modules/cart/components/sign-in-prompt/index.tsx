import LocalizedClientLink from "@modules/common/components/localized-client-link"

const SignInPrompt = () => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bo-line bg-bo-surface p-4">
      <div>
        <p className="m-0 font-heading text-bo-base font-bold">
          Bereits Kunde bei BikeOne?
        </p>
        <p className="m-0 text-bo-base text-bo-ink-muted">
          Melde dich an für gespeicherte Adressen und deine Bestellhistorie.
        </p>
      </div>
      <LocalizedClientLink
        href="/account"
        data-testid="sign-in-button"
        className="btn btn--ghost whitespace-nowrap"
      >
        Anmelden
      </LocalizedClientLink>
    </div>
  )
}

export default SignInPrompt
