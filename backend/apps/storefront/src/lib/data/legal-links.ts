import { SITES } from "./business.generated"

// NEXT_PUBLIC_SITE_ENV=prod links the production website; anything else (unset
// included) the dev one, so a forgotten variable never points a dev shop at production.
export const WEBSITE_URL =
  SITES.website[process.env.NEXT_PUBLIC_SITE_ENV === "prod" ? "prod" : "dev"]

// Impressum and Datenschutzerklärung live on the website (website/).
export const IMPRESSUM_URL = `${WEBSITE_URL}/impressum/`
export const DATENSCHUTZ_URL = `${WEBSITE_URL}/datenschutz/`
