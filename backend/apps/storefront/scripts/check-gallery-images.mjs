// Self-check for src/lib/util/gallery-images.ts: `node scripts/check-gallery-images.mjs` (Node >= 22.18 strips the types).
import assert from "node:assert/strict"
import { galleryImages } from "../src/lib/util/gallery-images.ts"

const ids = (images) => images.map((i) => i.id)
const none = () => undefined

// cervelo-s5: every variant has exactly one photo; the untagged rank-0 photo belongs to Force / Reef Blue.
const s5Images = [
  { id: "GFX2C", metadata: {} },
  { id: "GFX1C", metadata: { option_title: "Farbe", option_value: "Five Black" } },
  { id: "GDI1C", metadata: { option_title: "Farbe", option_value: "Five Black" } },
  { id: "GDI2C", metadata: { option_title: "Farbe", option_value: "Reef Blue" } },
]
const v = (gear, color, image) => ({ gear, color, images: [{ id: image }] })
const s5 = [
  v("Force", "Reef Blue", "GFX2C"),
  v("Force", "Five Black", "GFX1C"),
  v("Dura-Ace", "Five Black", "GDI1C"),
  v("Dura-Ace", "Reef Blue", "GDI2C"),
]
const pick = (sel) => s5.filter((x) => Object.entries(sel).every(([k, val]) => x[k] === val))

// Switching Schaltung changes the photo; the blue rank-0 photo never shows under Five Black.
assert.deepEqual(ids(galleryImages(s5Images, s5, pick({ gear: "Force", color: "Five Black" }), none)), ["GFX1C"])
assert.deepEqual(ids(galleryImages(s5Images, s5, pick({ gear: "Dura-Ace", color: "Five Black" }), none)), ["GDI1C"])
assert.deepEqual(ids(galleryImages(s5Images, s5, pick({ gear: "Force", color: "Reef Blue" }), none)), ["GFX2C"])

// Partial selection (no size, or only a colour): the union, in rank order.
assert.deepEqual(ids(galleryImages(s5Images, s5, pick({ color: "Five Black" }), none)), ["GFX1C", "GDI1C"])

// wilier-adlar: a shared photo (Medusa lists an unlinked image under every variant) goes after the specific ones.
const adlarImages = [{ id: "shared" }, { id: "green" }, { id: "grey" }]
const adlar = [
  { images: [{ id: "shared" }, { id: "green" }] },
  { images: [{ id: "shared" }, { id: "grey" }] },
]
assert.deepEqual(ids(galleryImages(adlarImages, adlar, [adlar[1]], none)), ["grey", "shared"])

// No variant matches, or nothing linked: the tag rule (tagged for the selection, then untagged).
const byTitle = (t) => (t === "Farbe" ? "Five Black" : undefined)
assert.deepEqual(ids(galleryImages(s5Images, s5, [], byTitle)), ["GFX1C", "GDI1C", "GFX2C"])
assert.deepEqual(ids(galleryImages(s5Images, [{ images: [] }], [{ images: null }], byTitle)), ["GFX1C", "GDI1C", "GFX2C"])
assert.deepEqual(galleryImages([], [], [], none), [])

console.log("gallery-images: ok")
