import { create } from 'zustand'
import { getMe } from '../api/auth.api'

export const useAuthStore = create((set) => ({
  user: null,
  hydrated: false,

  setUser: (user) => set({ user }),

  // Called once on app mount to rehydrate auth from existing cookie
  hydrate: async () => {
    try {
      const data = await getMe()
      set({ user: data.user, hydrated: true })
    } catch {
      set({ user: null, hydrated: true })
    }
  },

  logout: () => set({ user: null }),
}))
