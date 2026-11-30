import { SITES } from "./business.generated"

// The website follows the shop's own origin (NEXT_PUBLIC_BASE_URL, required): the production shop
// (SITES.shop.prod) links the production website, every other origin (dev shop, localhost) the dev
// one. No second variable to forget on production; a move of the domains stays one value in business-data/.
// Same rule in scripts/check-website-links.mjs.
const shopOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_BASE_URL ?? "").origin
  } catch {
    return ""
  }
})()
export const WEBSITE_URL =
  SITES.website[shopOrigin === new URL(SITES.shop.prod).origin ? "prod" : "dev"]

// Impressum and Datenschutzerklärung live on the website (website/).
export const IMPRESSUM_URL = `${WEBSITE_URL}/impressum/`
export const DATENSCHUTZ_URL = `${WEBSITE_URL}/datenschutz/`
