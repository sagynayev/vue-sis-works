import { defineStore } from 'pinia'
import { api } from '../actions/api'

export const useModerationStore = defineStore('moderation', {
  state: () => ({ stats: null, users: [], reports: [] }),
  actions: {
    async loadStats() {
      const { data } = await api.get('/moderation/stats')
      this.stats = data
    },
    async loadUsers() {
      const { data } = await api.get('/moderation/users')
      this.users = data
    },
    async loadReports() {
      const { data } = await api.get('/moderation/reports')
      this.reports = data
    },
    async changeMembership(id, status) {
      const { data } = await api.post('/moderation/users/' + id + '/membership', { status })
      this.users = this.users.map(user => user.id === id ? data : user)
    },
    async setVisibility(id, hidden, reason) {
      const { data } = await api.post('/moderation/items/' + id + '/visibility', { hidden, reason })
      return data
    },
    async resolveReport(id) {
      await api.post('/moderation/reports/' + id + '/resolve')
      this.reports = this.reports.map(report => report.id === id ? { ...report, status: 'resolved' } : report)
    },
  },
})
