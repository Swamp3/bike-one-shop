// `node scripts/check-website-links.mjs [base]` against a running shop (default http://localhost:8000): the header, the mobile menu
// and the footer link the website origin from business-data/ that NEXT_PUBLIC_SITE_ENV picks (prod, otherwise dev), and so do the
// Impressum and Datenschutz links. Set NEXT_PUBLIC_SITE_ENV as the server was started. No dependency.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const { sites } = JSON.parse(fs.readFileSync(path.join(APP, "../../../business-data/data/company.json"), "utf8"))
const origin = sites.website[process.env.NEXT_PUBLIC_SITE_ENV === "prod" ? "prod" : "dev"]
const base = (process.argv[2] || "http://localhost:8000").replace(/\/$/, "")

const html = await (await fetch(`${base}/de`)).text()
const problems = []
const links = [...html.matchAll(/<a\b[^>]*\bdata-website-link\b[^>]*>/g)].map((m) => m[0].match(/href="([^"]*)"/)?.[1])
if (links.length !== 3) problems.push(`${links.length} website links (data-website-link), want 3: header, mobile menu, footer`)
for (const href of links) if (href !== `${origin}/`) problems.push(`website link ${href}, want ${origin}/`)
for (const page of ["impressum", "datenschutz"]) if (!html.includes(`href="${origin}/${page}/"`)) problems.push(`no link to ${origin}/${page}/`)
for (const p of problems) console.error(`  ${p}`)
console.log(`website links: ${problems.length ? `FAILED (${problems.length})` : `ok (${links.length} to ${origin}/)`}`)
process.exit(problems.length ? 1 : 0)
