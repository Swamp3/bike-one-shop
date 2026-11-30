import { getBaseURL } from "@lib/util/env"
import { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { Toaster } from "sonner"
import "styles/globals.css"

// Brand fonts: the design system's German-only cuts (synced copies), self-hosted. next/font hashes the family
// names and adds an Arial fallback scaled to each font's metrics (adjustFontFallback), so the swap barely moves text.
// Space Grotesk only in 700: headings and every other display text use 700 like the website (owner decision 2026-11-30).
const display = localFont({
  src: [{ path: "../styles/design-system/fonts/space-grotesk-de-700.woff2", weight: "700" }],
  variable: "--font-brand-display",
  display: "swap",
})
const body = localFont({
  src: [
    { path: "../styles/design-system/fonts/inter-de-400.woff2", weight: "400" },
    { path: "../styles/design-system/fonts/inter-de-600.woff2", weight: "600" },
    { path: "../styles/design-system/fonts/inter-de-700.woff2", weight: "700" },
  ],
  variable: "--font-brand-body",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  applicationName: "BikeOne",
  // A page's own openGraph block replaces this one, it does not merge: such pages must repeat siteName/locale.
  openGraph: { siteName: "BikeOne", locale: "de_DE", type: "website" },
  // The website's icon set (the red 1); the share image is src/app/opengraph-image.png (the website's og-default).
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: "/apple-touch-icon.png",
  },
}

// header-bg of the design system: the chrome is dark in both schemes.
export const viewport: Viewport = { themeColor: "#121212" }

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html
      lang="de"
      data-mode="light"
      className={`${display.variable} ${body.variable}`}
    >
      <body className="bg-bo-bg text-bo-ink font-sans antialiased">
        <main className="relative">{props.children}</main>
        <Toaster
          position="bottom-center"
          toastOptions={{
            classNames: {
              toast:
                "!rounded-lg !border !border-bo-line !bg-bo-ink !text-bo-bg !shadow-lg",
              title: "!font-sans !text-bo-base !font-semibold",
            },
          }}
        />
      </body>
    </html>
  )
}
