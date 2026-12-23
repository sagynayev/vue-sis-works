import { defineStore } from 'pinia'
import { api, tokenKey } from '../actions/api'

export const useAuthStore = defineStore('auth', {
  state: () => ({ token: localStorage.getItem(tokenKey), user: null, stats: null }),
  getters: {
    isModerator: state => state.user?.role === 'moderator',
    isVerified: state => state.user?.membership === 'verified' || state.user?.role === 'moderator',
  },
  actions: {
    async authenticate(mode, details) {
      const { data } = await api.post('/' + mode, details)
      this.token = data.token
      this.user = data.user
      localStorage.setItem(tokenKey, data.token)
    },
    async restore() {
      try {
        const { data } = await api.get('/me')
        this.user = data
      } catch (error) {
        if (error.response?.status !== 401) throw error
        this.clear()
      }
    },
    async loadProfile() {
      const { data } = await api.get('/profile')
      this.user = data.user
      this.stats = data.stats
    },
    async updateProfile(name) {
      const { data } = await api.patch('/profile', { name })
      this.user = data
    },
    async logout() {
      try {
        await api.post('/logout')
      } catch (error) {
        if (error.response?.status !== 401) throw error
      }
      this.clear()
    },
    clear() {
      this.token = null
      this.user = null
      this.stats = null
      localStorage.removeItem(tokenKey)
    },
  },
})
