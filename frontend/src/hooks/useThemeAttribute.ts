import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import { useTheme } from '../site/theme'

/** Sätter temat på <html>, där themes.css läser det. Admin är alltid neutralt. */
export function useThemeAttribute(): void {
  const theme = useTheme()
  const { pathname } = useLocation()
  const shown = pathname.startsWith('/admin') ? null : theme
  // Layout, så att sidan aldrig hinner visas i fel färger.
  useLayoutEffect(() => {
    const root = document.documentElement
    if (shown) root.setAttribute('data-theme', shown)
    else root.removeAttribute('data-theme')
    // Webbläsarens egen list på mobilen följer med sidans bakgrund.
    const background = getComputedStyle(root).getPropertyValue('--bg').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }, [shown])
}
