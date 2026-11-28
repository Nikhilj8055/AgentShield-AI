// src/store/authStore.js
// Zustand auth store — persists token and user to localStorage.

import { create } from 'zustand'

function loadFromStorage() {
  try {
    const token = localStorage.getItem('agentshield_token')
    const userRaw = localStorage.getItem('agentshield_user')
    const user = userRaw ? JSON.parse(userRaw) : null
    return { token, user }
  } catch {
    return { token: null, user: null }
  }
}

export const useAuthStore = create((set) => ({
  ...loadFromStorage(),

  setAuth: (token, user) => {
    localStorage.setItem('agentshield_token', token)
    localStorage.setItem('agentshield_user', JSON.stringify(user))
    set({ token, user })
  },

  updateUser: (user) => {
    localStorage.setItem('agentshield_user', JSON.stringify(user))
    set({ user })
  },

  logout: () => {
    localStorage.removeItem('agentshield_token')
    localStorage.removeItem('agentshield_user')
    set({ token: null, user: null })
  },

  isAuthenticated: () => {
    const { token } = loadFromStorage()
    return !!token
  },
}))
