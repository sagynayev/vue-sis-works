import axios from 'axios'

export const api = axios.create({ baseURL: '/api', timeout: 10000 })
export const tokenKey = 'campus-swap-token'

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(tokenKey)
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

api.interceptors.response.use(
  response => response,
  error => {
    error.userMessage = error.response?.data?.message || 'Could not reach the server. Please try again.'
    if (error.response?.status === 401 &&
        !['/login', '/register', '/me', '/logout'].includes(error.config?.url) &&
        error.config?.headers?.Authorization === 'Bearer ' + localStorage.getItem(tokenKey)) {
      window.dispatchEvent(new Event('session-expired'))
    }
    return Promise.reject(error)
  },
)
