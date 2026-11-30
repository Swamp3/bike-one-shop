const c = require("ansi-colors");

const requiredEnvs = [
  {
    key: "NEXT_PUBLIC_MEDUSA_BACKEND_URL",
    description: "Public URL of the Medusa backend, also used for image hosts.",
  },
  {
    key: "NEXT_PUBLIC_BASE_URL",
    description:
      "Public URL of this storefront. Canonical URLs and the sitemap use it, and it picks the website the shop links: the production shop origin links the production website, any other the dev one (src/lib/data/legal-links.ts).",
  },
  {
    key: "NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY",
    // TODO: we need a good doc to point this to
    description:
      "Learn how to create a publishable key: https://docs.medusajs.com/v2/resources/storefront-development/publishable-api-keys",
  },
];

// The shop origins from the synced business-data module (inside this app; the JSON object literal is valid JSON).
function shopOrigins() {
  const src = require("fs").readFileSync(require("path").join(__dirname, "src/lib/data/business.generated.ts"), "utf8")
  const sites = JSON.parse(src.match(/export const SITES: Sites = (\{[\s\S]*?\n\})/)[1])
  return [sites.shop.prod, sites.shop.dev].map((u) => new URL(u).origin)
}

// A build (NODE_ENV=production) whose base URL is not a known shop origin would silently link the dev website
// (src/lib/data/legal-links.ts): Impressum and Datenschutz must point at the right site, so it fails instead.
function checkBaseUrl() {
  const value = process.env.NEXT_PUBLIC_BASE_URL
  if (process.env.NODE_ENV !== "production" || !value) return
  let url
  try { url = new URL(value) } catch { url = null }
  const loopback = url && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  if (url && (loopback || shopOrigins().includes(url.origin))) return
  console.error(
    c.red.bold(
      `\nNEXT_PUBLIC_BASE_URL is "${value}": a build needs a shop origin from business-data (${shopOrigins().join(", ")}) or localhost.\n`
    )
  )
  process.exit(1)
}

function checkEnvVariables() {
  checkBaseUrl()
  const missingEnvs = requiredEnvs.filter(function (env) {
    c;
    return !process.env[env.key];
  });

  if (missingEnvs.length > 0) {
    console.error(
      c.red.bold("\n🚫 Error: Missing required environment variables\n")
    );

    missingEnvs.forEach(function (env) {
      console.error(c.yellow(`  ${c.bold(env.key)}`));
      if (env.description) {
        console.error(c.dim(`    ${env.description}\n`));
      }
    });

    console.error(
      c.yellow(
        "\nPlease set these variables in your .env file or environment before starting the application.\n"
      )
    );

    process.exit(1);
  }
}

module.exports = checkEnvVariables;
