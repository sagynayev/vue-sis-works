import axios from 'axios'

export const api = axios.create({ baseURL: '/api', timeout: 8000 })

export function errorMessage(error) {
  return error.response?.data?.message || 'Could not reach the library. Please try again.'
}
