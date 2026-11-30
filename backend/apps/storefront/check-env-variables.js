const c = require("ansi-colors");

const requiredEnvs = [
  {
    key: "NEXT_PUBLIC_MEDUSA_BACKEND_URL",
    description: "Public URL of the Medusa backend, also used for image hosts.",
  },
  {
    key: "NEXT_PUBLIC_BASE_URL",
    description:
      "Public URL of this storefront. Canonical URLs and the sitemap use it.",
  },
  {
    key: "NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY",
    // TODO: we need a good doc to point this to
    description:
      "Learn how to create a publishable key: https://docs.medusajs.com/v2/resources/storefront-development/publishable-api-keys",
  },
];

function checkEnvVariables() {
  // Optional, defaults to dev (src/lib/data/legal-links.ts); a typo must not silently mean dev on production.
  const siteEnv = process.env.NEXT_PUBLIC_SITE_ENV
  if (siteEnv && siteEnv !== "dev" && siteEnv !== "prod") {
    console.error(
      c.red.bold(
        `\nNEXT_PUBLIC_SITE_ENV is "${siteEnv}": use dev or prod (unset means dev).\n`
      )
    );
    process.exit(1);
  }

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
