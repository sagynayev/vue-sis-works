import { defineStore } from 'pinia'
import { api } from '../actions/api'
import { useAuthStore } from './auth'

export const readingStatuses = ['To read', 'Reading', 'Finished']

export const useLibraryStore = defineStore('library', {
  state: () => ({ books: null, shelf: {} }),
  actions: {
    async loadBooks() {
      if (this.books) return
      const { data } = await api.get('/books')
      this.books = data
    },
    async loadBook(id) {
      const { data } = await api.get('/books/' + id)
      return data
    },
    async loadShelf() {
      const auth = useAuthStore()
      const token = auth.token
      const { data } = await api.get('/shelf', { headers: auth.headers })
      if (auth.token === token) this.shelf = data
    },
    async saveEntry(bookId, entry) {
      const auth = useAuthStore()
      const token = auth.token
      const { data } = await api.post('/shelf', { bookId, ...entry }, { headers: auth.headers })
      if (auth.token === token) this.shelf = data
    },
    async addBook(book) {
      const auth = useAuthStore()
      const { data } = await api.post('/books', book, { headers: auth.headers })
      this.books?.push(data)
      return data
    },
  },
})
