"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"
import { usePathname } from "next/navigation"

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  // The editor is always dark, so the IDE shell is too
  const forcedTheme = usePathname()?.startsWith("/playground") ? "dark" : undefined
  return <NextThemesProvider {...props} forcedTheme={forcedTheme}>{children}</NextThemesProvider>
}