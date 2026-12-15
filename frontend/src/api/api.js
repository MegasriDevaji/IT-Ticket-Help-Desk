import axios from 'axios'

export const TOKEN_KEY = 'it_support_token'
export const USER_KEY = 'it_support_user'

const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 45000,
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
      const isLoginRoute =
        window.location.pathname === '/login' || window.location.hash.startsWith('#/login')
      if (!isLoginRoute) {
        window.dispatchEvent(new CustomEvent('auth-expired'))
      }
    }
    const validationMessages = error.response?.data?.errors
      ?.map((item) => item.path || item.param ? `${item.path || item.param}: ${item.msg}` : item.msg)
      .filter(Boolean)
    const responseMessage = error.response?.data?.message
    const message =
      (error.code === 'API_URL_NOT_CONFIGURED' && error.message) ||
      (responseMessage === 'Validation failed' && validationMessages?.length && validationMessages.join('; ')) ||
      responseMessage ||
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

const extractTicketList = (data) =>
  data?.tickets || data?.data?.tickets || data?.data || (Array.isArray(data) ? data : [])

export const fetchAllTickets = async (params = {}) => {
  const firstResponse = await ticketApi.list({ limit: 100, page: 1, ...params })
  const firstItems = extractTicketList(firstResponse.data)
  const totalPages = firstResponse.data?.pagination?.totalPages || 1
  if (totalPages <= 1) return firstItems

  const remaining = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      ticketApi.list({ limit: 100, page: index + 2, ...params }).then((res) => extractTicketList(res.data))
    )
  )
  return [firstItems, ...remaining].flat()
}

export default api
