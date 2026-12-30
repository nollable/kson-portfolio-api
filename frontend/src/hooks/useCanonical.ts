import { useEffect } from 'react'
import { useLocation } from 'react-router'

/**
 * Håller canonical i synk när man byter sida utan omladdning.
 * Vid första laddningen har nginx redan satt rätt adress (se nginx.conf).
 */
export function useCanonical() {
  const { pathname } = useLocation()
  useEffect(() => {
    const path = /^(\/projects\/[a-z0-9-]+|\/mc(\/[a-z0-9-]+)?(?=\/|$))/.exec(pathname)?.[0] ?? '/'
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `https://kson.nu${path}`)
  }, [pathname])
}
