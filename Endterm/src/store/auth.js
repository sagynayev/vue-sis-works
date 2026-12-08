import { defineStore } from 'pinia'
import { api } from '../actions/api'

const tokenKey = 'online-library-token'

export const useAuthStore = defineStore('auth', {
  state: () => ({ token: localStorage.getItem(tokenKey), user: null }),
  getters: {
    isAdmin: (state) => state.user?.role === 'admin',
    headers: (state) => ({ Authorization: 'Bearer ' + state.token }),
  },
  actions: {
    async authenticate(mode, credentials) {
      const { data } = await api.post('/' + mode, credentials)
      this.token = data.token
      this.user = data.user
      localStorage.setItem(tokenKey, this.token)
    },
    async restore() {
      try {
        const { data } = await api.get('/me', { headers: this.headers })
        this.user = data
      } catch (error) {
        if (error.response?.status !== 401) throw error
        this.clear()
      }
    },
    async logout() {
      await api.post('/logout', {}, { headers: this.headers })
      this.clear()
    },
    clear() {
      this.token = null
      this.user = null
      localStorage.removeItem(tokenKey)
    },
  },
})
