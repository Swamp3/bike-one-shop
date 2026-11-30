// `npm run design` (also the first step of `npm run lint`): the shop takes its design from design-system/ and adds no colour of its own.
//  (a) src/styles/design-system/ holds exactly the synced copies of design-system/dist (tokens, dark scheme, Tailwind preset, fonts):
//      byte-equal, no other file. Fix: `npm run design:sync`, never edit them by hand.
//  (b) no font from Google (next/font/google, fonts.googleapis.com, fonts.gstatic.com) in src/ or the app config.
//  (c) ratchet: the hard-coded colours in src/ (#hex, rgb()/hsl(), Tailwind arbitrary colour classes such as bg-[#...]), font sizes
//      (text-[13px], Medusa's fixed txt-* classes, a CSS font-size number) and radii (rounded-[7px], a CSS border-radius number) may
//      not exceed design-baseline.json; when a count drops, lower the baseline to it in the same change. Sizes and radii come from
//      the tokens: text-bo-* or text-xs ... text-6xl (tailwind.config.js maps them onto --text-*), rounded / -lg / -full (--radius*).
//      Line lengths in ch (max-w-[60ch]) count too: em or rem instead (guidelines 2).
//  (d) src/lib/data/business.generated.ts is byte-equal to business-data/dist/storefront (fix: `make data-sync`), and no other file
//      in src/ writes a store fact as a literal (phone numbers in any spacing, store e-mails, the streets, opening time ranges):
//      they come from that module, so a change in business-data/ reaches every page. No allowlist.
//  (e) no website origin (bike-one.org, bike-one.dev) written in src/: links use WEBSITE_URL (lib/data/legal-links.ts), which
//      picks the origin by the shop's own NEXT_PUBLIC_BASE_URL. Self-check of the rendered links: scripts/check-website-links.mjs.
// No dependency; pure node. Self-check: scripts/check-design.mjs.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { ROOT as DS } from "../../../../design-system/scripts/lib.mjs"
import { APPS, sync } from "../../../../design-system/scripts/sync.mjs"
import { sync as dataSync } from "../../../../business-data/scripts/sync.mjs"

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const SYNCED = path.join(path.dirname(DS), APPS.storefront.dir)

export const RULES = {
  hex: /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi,
  colorFunction: /\b(?:rgba?|hsla?)\(/gi,
  arbitraryColor: /\b[a-z-]+-\[(?:#|rgba?\(|hsla?\()/gi,
  fontSize: /\btext-\[\d*\.?\d+(?:px|r?em)\]|\btxt-[a-z]|font-size:\s*\.?\d/gi,
  radius: /\brounded(?:-[trblse]{1,2})?-\[|border-radius:\s*\.?\d/gi,
  chWidth: /(?<![\w.#-])\d*\.?\d+ch\b/g,
}
const WHAT = { hex: "colours", colorFunction: "colours", arbitraryColor: "colours", fontSize: "font sizes", radius: "radii", chWidth: "ch widths" }
const FIX = { colours: "a token (bo-* class or var(--...))", "font sizes": "a token size (text-bo-*, text-sm ...)", radii: "rounded, rounded-lg or rounded-full (--radius*)", "ch widths": "em or rem (ch follows the font and moves when it swaps)" }
export const WEBSITE_HOST = /bike-one\.(?:org|dev)\b/i
export const GOOGLE_FONTS = /next\/font\/google|fonts\.(?:googleapis|gstatic)\.com/

/** { hex: n, colorFunction: n, arbitraryColor: n, fontSize: n, radius: n } for one file's text. */
export const count = (text) =>
  Object.fromEntries(Object.entries(RULES).map(([k, re]) => [k, (text.match(re) ?? []).length]))

/** Problems of the counts against the baseline: a count above it fails, a count below it asks to lower the baseline. */
export function ratchet(counts, baseline) {
  const problems = []
  for (const k of Object.keys(RULES)) {
    const have = counts[k] ?? 0, base = baseline[k] ?? 0
    if (have > base) problems.push(`${k}: ${have} hard-coded ${WHAT[k]} in src/, the baseline allows ${base}: use ${FIX[WHAT[k]]} instead`)
    if (have < base) problems.push(`${k}: ${have} hard-coded ${WHAT[k]} in src/, below the baseline ${base}: lower "${k}" in design-baseline.json to ${have}`)
  }
  return problems
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** [what, RegExp] for each store fact that src/ may not write by hand, built from business-data's stores.json. */
export function factPatterns(stores) {
  const phone = (p) => new RegExp(p.replace(/\D/g, "").replace(/^0/, "").split("").join("[\\s/-]*"))
  const street = (st) => new RegExp(escape(st.split(" ")[0].replace(/stra(?:ß|ss)e$/i, "str")), "i")
  return [
    ...stores.flatMap((st) => [
      [`the ${st.name} phone`, phone(st.phone)],
      [`the ${st.name} e-mail`, new RegExp(escape(st.email), "i")],
      [`the ${st.name} street`, street(st.street)],
    ]),
    ["an opening time range", /\b\d{1,2}:\d\d ?[–-] ?\d{1,2}:\d\d\b/],
  ]
}

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

function run() {
  const problems = []
  // (a) byte-equal copies, nothing else in the folder
  for (const f of sync("storefront", { check: true, fonts: true })) problems.push(`${f} differs from design-system/dist or is missing: run npm run design:sync`)
  const want = new Set([...Object.values(APPS.storefront.files), "fonts.css", ...fs.readdirSync(path.join(DS, "dist/fonts")).map((f) => `fonts/${f}`)])
  if (fs.existsSync(SYNCED)) for (const f of walk(SYNCED)) if (!want.has(path.relative(SYNCED, f))) problems.push(`${path.relative(APP, f)} is no file of design-system/dist: delete it (the folder holds synced copies only)`)
  // (d) the business-data copy, and no store fact outside it
  for (const f of dataSync("storefront", { check: true })) problems.push(`${f} differs from business-data/dist or is missing: run make data-sync`)
  const GENERATED = path.join(APP, "src/lib/data/business.generated.ts")
  const facts = factPatterns(JSON.parse(fs.readFileSync(path.join(path.dirname(DS), "business-data/data/stores.json"), "utf8")).stores)
  // (b) and (c) over src/ and the config
  const totals = Object.fromEntries(Object.keys(RULES).map((k) => [k, 0]))
  const perFile = []
  const files = walk(path.join(APP, "src")).filter((f) => /\.(tsx?|jsx?|mjs|cjs|css)$/.test(f) && !f.startsWith(SYNCED + path.sep))
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8"), c = count(text), rel = path.relative(APP, f)
    if (f !== GENERATED && WEBSITE_HOST.test(text)) problems.push(`${rel}: writes the website origin; use WEBSITE_URL from src/lib/data/legal-links.ts`)
    if (f !== GENERATED) for (const [what, re] of facts) if (re.test(text)) problems.push(`${rel}: writes ${what} as a literal; use STORES from src/lib/data/stores.ts (business-data/)`)
    if (GOOGLE_FONTS.test(text)) problems.push(`${rel}: loads a font from Google; the fonts are self-hosted (next/font/local on src/styles/design-system/fonts)`)
    for (const k of Object.keys(RULES)) totals[k] += c[k]
    perFile.push([rel, c])
  }
  for (const f of ["next.config.js", "tailwind.config.js"]) if (GOOGLE_FONTS.test(fs.readFileSync(path.join(APP, f), "utf8"))) problems.push(`${f}: loads a font from Google`)
  const baseline = JSON.parse(fs.readFileSync(path.join(APP, "design-baseline.json"), "utf8"))
  const over = ratchet(totals, baseline)
  problems.push(...over)
  for (const what of new Set(Object.values(WHAT))) {
    const keys = Object.keys(WHAT).filter((k) => WHAT[k] === what)
    if (!over.some((p) => p.includes(`hard-coded ${what}`) && p.includes("the baseline allows"))) continue
    const top = perFile.map(([f, c]) => [f, keys.reduce((n, k) => n + c[k], 0)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([f, n]) => `${f} ${n}`)
    problems.push(`most ${what}: ${top.join(", ")}`)
  }
  for (const p of problems) console.error(`  ${p}`)
  console.log(`design: ${problems.length ? `FAILED (${problems.length})` : "ok"} (${files.length} files; colours hex ${totals.hex}, rgb/hsl ${totals.colorFunction}, arbitrary classes ${totals.arbitraryColor}; font sizes ${totals.fontSize}; radii ${totals.radius}; ch ${totals.chWidth})`)
  return problems.length ? 1 : 0
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(run())
