import { useEffect } from 'react'
import { useAuthStore } from '../store/authStore'

/**
 * Call once at the top of the component tree (e.g. App.jsx or main.jsx).
 * Hits /api/auth/me to restore session from httpOnly cookie on page load.
 */
export function useAuthHydration() {
  const hydrate = useAuthStore((s) => s.hydrate)
  const hydrated = useAuthStore((s) => s.hydrated)

  useEffect(() => {
    if (!hydrated) hydrate()
  }, [hydrate, hydrated])

  return hydrated
}
