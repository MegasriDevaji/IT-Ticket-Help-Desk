import axios from 'axios'

export const TOKEN_KEY = 'it_support_token'
export const USER_KEY = 'it_support_user'

const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  if (!apiBaseUrl) {
    const error = new Error('VITE_API_URL is not configured. Set it in the Vercel project environment variables.')
    error.code = 'API_URL_NOT_CONFIGURED'
    return Promise.reject(error)
  }
  const token = sessionStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY)
      sessionStorage.removeItem(USER_KEY)
      if (window.location.pathname !== '/login') {
        window.dispatchEvent(new CustomEvent('auth-expired'))
      }
    }
    const message =
      (error.code === 'API_URL_NOT_CONFIGURED' && error.message) ||
      error.response?.data?.message ||
      error.response?.data?.error ||
      (error.code === 'ECONNABORTED' ? 'The request timed out.' : 'Unable to contact the server.')
    return Promise.reject(new Error(message))
  },
)

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
}

export const ticketApi = {
  create: (payload) => api.post('/tickets', payload),
  list: (params) => api.get('/tickets', { params }),
  action: (id, payload) => api.patch(`/tickets/${id}/action`, payload),
  get: (id) => api.get(`/tickets/${id}`),
  managerDashboard: () => api.get('/manager/dashboard'),
}

export default api
