"use client"

import { useParams, usePathname } from "next/navigation"

import LocalizedClientLink from "@modules/common/components/localized-client-link"

/** A link of the dark category bar; the current category carries aria-current, which draws the --accent bar like the website menu. */
export default function CategoryBarLink({
  href,
  className,
  children,
}: {
  href: string
  className: string
  children: React.ReactNode
}) {
  const { countryCode } = useParams()
  const current = usePathname() === `/${countryCode}${href}`
  return (
    <LocalizedClientLink
      href={href}
      aria-current={current ? "page" : undefined}
      className={className}
    >
      {children}
    </LocalizedClientLink>
  )
}
