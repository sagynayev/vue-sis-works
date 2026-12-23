import { defineStore } from 'pinia'
import { api, tokenKey } from '../actions/api'

export const categories = ['Textbooks', 'Electronics', 'Stationery', 'Other']
export const conditions = ['Like new', 'Good', 'Fair']
export const statusLabels = { available: 'Available', reserved: 'Reserved', collected: 'Collected' }

const endpoints = {
  catalog: '/items',
  mine: '/my-items',
  reservations: '/my-reservations',
  favorites: '/favorites',
  moderation: '/moderation',
}

export const useItemsStore = defineStore('items', {
  state: () => ({ catalog: [], mine: [], reservations: [], favorites: [], moderation: [] }),
  actions: {
    async loadList(kind) {
      const token = localStorage.getItem(tokenKey)
      const { data } = await api.get(endpoints[kind])
      if (token === localStorage.getItem(tokenKey)) this[kind] = data
    },
    async loadItem(id) {
      const { data } = await api.get('/items/' + id)
      return data
    },
    async createItem(values) {
      const { data } = await api.post('/items', values)
      return data
    },
    async updateItem(id, values) {
      const { data } = await api.patch('/items/' + id, values)
      this.updateCachedItem(data)
      return data
    },
    async reserve(id) {
      const { data } = await api.post('/items/' + id + '/reservation')
      this.updateCachedItem(data)
      return data
    },
    async cancel(id) {
      const { data } = await api.delete('/items/' + id + '/reservation')
      this.updateCachedItem(data)
      return data
    },
    async complete(id) {
      const { data } = await api.post('/items/' + id + '/complete')
      this.updateCachedItem(data)
      return data
    },
    async remove(id) {
      const { data } = await api.delete('/items/' + id)
      for (const kind of Object.keys(endpoints)) {
        this[kind] = this[kind].filter(item => item.id !== id)
      }
      return data
    },
    async favorite(id, saved) {
      const { data } = saved
        ? await api.post('/items/' + id + '/favorite')
        : await api.delete('/items/' + id + '/favorite')
      this.updateCachedItem(data)
      if (!saved) this.favorites = this.favorites.filter(item => item.id !== id)
      return data
    },
    async report(id, reason) {
      const { data } = await api.post('/items/' + id + '/report', { reason })
      return data
    },
    updateCachedItem(updated) {
      for (const kind of Object.keys(endpoints)) {
        this[kind] = this[kind].map(item => item.id === updated.id ? updated : item)
      }
    },
  },
})
