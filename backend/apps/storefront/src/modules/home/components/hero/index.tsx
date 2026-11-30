import { getImageProps } from "next/image"

import { WEBSITE_URL } from "@lib/data/legal-links"

// The website's home poster (first frame of its hero film), copied from
// website/src/assets/photos/: the full frame from 48rem, a portrait crop below.
const common = { alt: "", sizes: "100vw", priority: true }
const {
  props: { srcSet: wideSrcSet },
} = getImageProps({ ...common, src: "/images/hero-poster.jpg", width: 1920, height: 1080 })
const {
  props: { srcSet: portraitSrcSet, ...img },
} = getImageProps({ ...common, src: "/images/hero-poster-portrait.jpg", width: 864, height: 1080 })

// The website's scrims (index.astro): strongest where the text is, from the
// bottom on a phone, from the bottom left on a wide screen.
const SCRIM_PHONE = "linear-gradient(180deg, var(--scrim-31) 0%, var(--scrim-73) 50%, var(--scrim-94) 100%)"
const SCRIM_WIDE =
  "linear-gradient(90deg, var(--scrim-90) 0%, var(--scrim-70) 38%, var(--scrim-20) 75%), linear-gradient(180deg, var(--scrim-20) 0%, var(--scrim-12) 35%, var(--scrim-85) 100%)"

// The guidelines' button recipe (website .btn / .dark .btn--ghost).
const BUTTON =
  "inline-flex min-h-12 items-center justify-center rounded-bo-radius border-2 px-6 py-3 font-sans text-bo-base font-bold leading-tight"

const Hero = () => {
  return (
    <section className="relative isolate flex min-h-[25rem] items-end overflow-hidden bg-bo-header-bg text-bo-header-text md:min-h-[32.5rem]">
      <picture className="absolute inset-0 -z-10">
        <source media="(min-width: 48rem)" srcSet={wideSrcSet} />
        <source srcSet={portraitSrcSet} />
        {/* eslint-disable-next-line @next/next/no-img-element -- art direction through getImageProps, as the Next.js docs show */}
        <img {...img} alt="" fetchPriority="high" className="h-full w-full object-cover" />
      </picture>
      <div className="absolute inset-0 -z-10 md:hidden" style={{ backgroundImage: SCRIM_PHONE }} />
      <div className="absolute inset-0 -z-10 hidden md:block" style={{ backgroundImage: SCRIM_WIDE }} />

      <div className="max-w-2xl px-4 pb-bo-7 pt-bo-8 md:px-6">
        <p className="m-0 font-heading text-bo-2 font-bold uppercase leading-none tracking-[0.16em]">
          Herbst-Saison 2026
        </p>
        <h1 className="mt-bo-3 font-heading text-bo-h1 font-bold leading-[1.15] text-balance">
          Dein Bike, deine Reise.
        </h1>
        <p className="mt-bo-3 max-w-prose text-bo-base leading-relaxed text-bo-header-muted">
          40+ Marken, persönliche Beratung in Oldenburg und Osnabrück, und
          eine Sitzposition, die wirklich passt — bevor du dich entscheidest.
        </p>
        <div className="mt-bo-5 flex flex-wrap gap-bo-3">
          <a
            href="#empfohlen"
            className={`${BUTTON} border-bo-accent-strong bg-bo-accent-strong text-bo-accent-ink hover:border-bo-accent-strong-hover hover:bg-bo-accent-strong-hover`}
          >
            Bikes entdecken
          </a>
          {/* shortcut: appointment booking lives on the website
              (/termin-buchen/); replace with an in-shop booking flow or the
              booking tool's embed once that is decided. */}
          <a
            href={`${WEBSITE_URL}/termin-buchen/`}
            className={`${BUTTON} border-bo-header-line-strong text-bo-header-text hover:border-bo-header-text hover:bg-bo-header-hover`}
          >
            Beratungstermin buchen
          </a>
        </div>
      </div>
    </section>
  )
}

export default Hero
