// Self-check for scripts/design.mjs: `node scripts/check-design.mjs`.
import assert from "node:assert/strict"
import { count, factPatterns, GOOGLE_FONTS, ratchet, WEBSITE_HOST } from "./design.mjs"

const none = { hex: 0, colorFunction: 0, arbitraryColor: 0, fontSize: 0, radius: 0, chWidth: 0 }
assert.deepEqual(count(`className="bg-[#ff0000] text-bo-ink"`), { ...none, hex: 1, arbitraryColor: 1 })
assert.deepEqual(count(`border-[rgba(245,242,238,.5)] color: rgb(0 0 0); hsl(1 2% 3%)`), { ...none, colorFunction: 3, arbitraryColor: 1 })
assert.deepEqual(count(`#fff #FFFFFF #ffffff80 #abcd`), { ...none, hex: 4 })
// not colours: an anchor, a hex-like word inside an id, a 5-digit run, a token class
assert.deepEqual(count(`href="#empfohlen" id="#add-to-cart" #12345 text-bo-accent-strong`), none)
// font sizes and radii: arbitrary classes (with variants and !), Medusa's txt-*, CSS numbers
assert.deepEqual(count(`text-[12.5px] md:text-[30px] !text-[.8rem] txt-compact-small font-size: 13px; font-size:.9em`), { ...none, fontSize: 6 })
assert.deepEqual(count(`rounded-[7px] rounded-tl-[4px] md:rounded-b-[9px] border-radius: 4px`), { ...none, radius: 4 })
// not sizes or radii: token classes, a colour or var() in brackets, Tailwind's named radii
assert.deepEqual(count(`text-bo-2 text-sm text-[var(--text-2)] text-bo-h1 rounded rounded-lg rounded-full border-radius: var(--radius)`), none)

assert.ok(GOOGLE_FONTS.test(`import { Inter } from "next/font/google"`))
assert.ok(GOOGLE_FONTS.test(`https://fonts.gstatic.com/s/inter`))
assert.ok(!GOOGLE_FONTS.test(`import localFont from "next/font/local"`))

assert.deepEqual(count(`max-w-[60ch] width: 39.5ch`), { ...none, chWidth: 2 })
// not ch widths: words with ch, a hex-like id
assert.deepEqual(count(`touch:min-h-11 search Rechtliches #12ch max-w-[39em]`), none)

const base = { hex: 5, colorFunction: 2, arbitraryColor: 1, fontSize: 3, radius: 1, chWidth: 0 }
assert.deepEqual(ratchet(base, base), [])
assert.match(ratchet({ ...base, hex: 6 }, base).join(), /hex: 6 hard-coded colours in src\/, the baseline allows 5/)
assert.match(ratchet({ ...base, arbitraryColor: 0 }, base).join(), /lower "arbitraryColor" in design-baseline\.json to 0/)
assert.match(ratchet({ ...base, fontSize: 4 }, base).join(), /fontSize: 4 hard-coded font sizes in src\/, the baseline allows 3: use a token size/)
assert.match(ratchet({ ...base, radius: 2 }, base).join(), /radius: 2 hard-coded radii .* use rounded, rounded-lg or rounded-full/)

const facts = factPatterns([{ name: "Oldenburg", street: "Rheinstraße 16", phone: "0441 984 894 83", email: "OL@bike-one.de" }])
const hits = (text) => facts.filter(([, re]) => re.test(text)).map(([what]) => what)
assert.deepEqual(hits(`Rheinstr. 16`), ["the Oldenburg street"])
assert.deepEqual(hits(`Rheinstrasse 16`), ["the Oldenburg street"])
assert.deepEqual(hits(`0441 984 894 83`), ["the Oldenburg phone"])
assert.deepEqual(hits(`tel:+4944198489483`), ["the Oldenburg phone"])
assert.deepEqual(hits(`ol@bike-one.de`), ["the Oldenburg e-mail"])
assert.deepEqual(hits(`Mo–Fr 10:00–18:00`), ["an opening time range"])
assert.deepEqual(hits(`Sa 9:30 - 14:00`), ["an opening time range"])
// not facts: a single time, another street, a short number
assert.deepEqual(hits(`ab 10:00 Uhr, Rheinland, 0441 12 34`), [])

assert.ok(WEBSITE_HOST.test(`href="https://bike-one.org/termin-buchen/"`))
assert.ok(WEBSITE_HOST.test(`https://bike-one.dev`))
assert.ok(!WEBSITE_HOST.test(`info@bike-one.de`))

console.log("check-design: ok")
