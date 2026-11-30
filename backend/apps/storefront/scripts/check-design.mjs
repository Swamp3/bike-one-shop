// Self-check for scripts/design.mjs: `node scripts/check-design.mjs`.
import assert from "node:assert/strict"
import { count, factPatterns, GOOGLE_FONTS, ratchet, WEBSITE_HOST } from "./design.mjs"

assert.deepEqual(count(`className="bg-[#ff0000] text-bo-ink"`), { hex: 1, colorFunction: 0, arbitraryColor: 1 })
assert.deepEqual(count(`border-[rgba(245,242,238,.5)] color: rgb(0 0 0); hsl(1 2% 3%)`), { hex: 0, colorFunction: 3, arbitraryColor: 1 })
assert.deepEqual(count(`#fff #FFFFFF #ffffff80 #abcd`), { hex: 4, colorFunction: 0, arbitraryColor: 0 })
// not colours: an anchor, a hex-like word inside an id, a 5-digit run, a token class
assert.deepEqual(count(`href="#empfohlen" id="#add-to-cart" #12345 text-bo-accent-strong`), { hex: 0, colorFunction: 0, arbitraryColor: 0 })

assert.ok(GOOGLE_FONTS.test(`import { Inter } from "next/font/google"`))
assert.ok(GOOGLE_FONTS.test(`https://fonts.gstatic.com/s/inter`))
assert.ok(!GOOGLE_FONTS.test(`import localFont from "next/font/local"`))

const base = { hex: 5, colorFunction: 2, arbitraryColor: 1 }
assert.deepEqual(ratchet(base, base), [])
assert.match(ratchet({ ...base, hex: 6 }, base).join(), /hex: 6 hard-coded colours in src\/, the baseline allows 5/)
assert.match(ratchet({ ...base, arbitraryColor: 0 }, base).join(), /lower "arbitraryColor" in design-baseline\.json to 0/)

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
