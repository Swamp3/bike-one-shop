const path = require("path")

module.exports = {
  darkMode: "class",
  // The design-system preset after Medusa's: colours, fonts, spacing of the shared tokens (bo-* keys, synced copy).
  presets: [
    require("@medusajs/ui-preset"),
    require("./src/styles/design-system/tailwind-preset.cjs"),
  ],
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/pages/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/modules/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // Sizes and radii only from the design tokens (owner decision 2026-11-30, guidelines 12a): Tailwind's names replace its own
    // scale, so text-sm or rounded-lg can only mean a token. Body text is --text-base, nothing is smaller than --text-1.
    // The bo-* names of the preset (text-bo-2, text-bo-h1, rounded-bo-radius ...) stay available through extend.
    fontSize: {
      xs: "var(--text-1)",
      sm: "var(--text-2)",
      base: "var(--text-base)",
      lg: "var(--text-7)",
      xl: "var(--text-8)",
      "2xl": "var(--text-10)",
      "3xl": "var(--text-h2)",
      "4xl": "var(--text-h1)",
      "5xl": "var(--text-h1)",
      "6xl": "var(--text-h1)",
    },
    // rounded = rounded-sm/-md/-lg = --radius (controls), rounded-xl/-2xl/-3xl = --radius-lg (cards, photos), rounded-full = pill.
    borderRadius: {
      none: "0px",
      DEFAULT: "var(--radius)",
      sm: "var(--radius)",
      md: "var(--radius)",
      lg: "var(--radius)",
      xl: "var(--radius-lg)",
      "2xl": "var(--radius-lg)",
      "3xl": "var(--radius-lg)",
      full: "var(--radius-pill)",
    },
    extend: {
      transitionProperty: {
        width: "width margin",
        height: "height",
        bg: "background-color",
        display: "display opacity",
        visibility: "visibility",
        padding: "padding-top padding-right padding-bottom padding-left",
      },
      colors: {
        grey: {
          0: "#FFFFFF",
          5: "#F9FAFB",
          10: "#F3F4F6",
          20: "#E5E7EB",
          30: "#D1D5DB",
          40: "#9CA3AF",
          50: "#6B7280",
          60: "#4B5563",
          70: "#374151",
          80: "#1F2937",
          90: "#111827",
        },
        // bo.* comes from the design-system preset; this key is the shop's older name of header-bg.
        bo: {
          header: "var(--header-bg)",
        },
      },
      maxWidth: {
        "8xl": "100rem",
      },
      screens: {
        "2xsmall": "320px",
        xsmall: "512px",
        small: "1024px",
        medium: "1280px",
        large: "1440px",
        xlarge: "1680px",
        "2xlarge": "1920px",
        // the website's touch rule: 44px targets on a phone or any coarse pointer (touch:min-h-11)
        touch: { raw: "(max-width: 47.99rem), (pointer: coarse)" },
      },
      // next/font/local (src/app/layout.tsx) sets --font-brand-*; the design-system stack follows as the fallback.
      // Prices and other numbers: tabular-nums (no mono face).
      fontFamily: {
        sans: ["var(--font-brand-body)", "var(--font-body)"],
        heading: ["var(--font-brand-display)", "var(--font-display)"],
      },
      keyframes: {
        ring: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "fade-in-right": {
          "0%": {
            opacity: "0",
            transform: "translateX(10px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateX(0)",
          },
        },
        "fade-in-top": {
          "0%": {
            opacity: "0",
            transform: "translateY(-10px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
        "fade-out-top": {
          "0%": {
            height: "100%",
          },
          "99%": {
            height: "0",
          },
          "100%": {
            visibility: "hidden",
          },
        },
        "accordion-slide-up": {
          "0%": {
            height: "var(--radix-accordion-content-height)",
            opacity: "1",
          },
          "100%": {
            height: "0",
            opacity: "0",
          },
        },
        "accordion-slide-down": {
          "0%": {
            "min-height": "0",
            "max-height": "0",
            opacity: "0",
          },
          "100%": {
            "min-height": "var(--radix-accordion-content-height)",
            "max-height": "none",
            opacity: "1",
          },
        },
        enter: {
          "0%": { transform: "scale(0.9)", opacity: 0 },
          "100%": { transform: "scale(1)", opacity: 1 },
        },
        leave: {
          "0%": { transform: "scale(1)", opacity: 1 },
          "100%": { transform: "scale(0.9)", opacity: 0 },
        },
        "slide-in": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(0)" },
        },
      },
      animation: {
        ring: "ring 2.2s cubic-bezier(0.5, 0, 0.5, 1) infinite",
        "fade-in-right":
          "fade-in-right 0.3s cubic-bezier(0.5, 0, 0.5, 1) forwards",
        "fade-in-top": "fade-in-top 0.2s cubic-bezier(0.5, 0, 0.5, 1) forwards",
        "fade-out-top":
          "fade-out-top 0.2s cubic-bezier(0.5, 0, 0.5, 1) forwards",
        "accordion-open":
          "accordion-slide-down 300ms cubic-bezier(0.87, 0, 0.13, 1) forwards",
        "accordion-close":
          "accordion-slide-up 300ms cubic-bezier(0.87, 0, 0.13, 1) forwards",
        enter: "enter 200ms ease-out",
        "slide-in": "slide-in 1.2s cubic-bezier(.41,.73,.51,1.02)",
        leave: "leave 150ms ease-in forwards",
      },
    },
  },
  plugins: [require("tailwindcss-radix")()],
}
