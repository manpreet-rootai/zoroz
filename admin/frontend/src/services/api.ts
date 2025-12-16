import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000'

export const adminApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
adminApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle token refresh
adminApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('admin_refresh_token')
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/admin/auth/refresh`, {
            refresh_token: refreshToken
          })

          const { access_token, refresh_token } = response.data
          localStorage.setItem('admin_access_token', access_token)
          localStorage.setItem('admin_refresh_token', refresh_token)

          // Retry the original request
          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return adminApi(originalRequest)
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('admin_access_token')
        localStorage.removeItem('admin_refresh_token')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

// Admin Auth API
export const adminAPI = {
  login: (email: string, password: string) => 
    adminApi.post('/admin/auth/login', new URLSearchParams({
      username: email,
      password: password
    }), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }),

  refresh: (refreshToken: string) => 
    adminApi.post('/admin/auth/refresh', { refresh_token: refreshToken }),

  getMe: () => adminApi.get('/admin/auth/me'),
}

// Admin Orders API
export const adminOrdersAPI = {
  getAll: (params?: {
    skip?: number
    limit?: number
    status?: string
    search?: string
  }) => adminApi.get('/admin/orders/', { params }),

  getById: (id: number) => adminApi.get(`/admin/orders/${id}`),

  updateStatus: (id: number, status: string, note?: string) => 
    adminApi.patch(`/admin/orders/${id}/status`, { status, note }),

  acceptOrder: (id: number) => 
    adminApi.post(`/admin/orders/${id}/accept`),

  declineOrder: (id: number, reason: string) => 
    adminApi.post(`/admin/orders/${id}/decline`, { reason }),

  getEvents: (id: number) => 
    adminApi.get(`/admin/orders/${id}/events`),

  getStats: () => adminApi.get('/admin/orders/stats/summary'),
}

// Admin Users API
export const adminUsersAPI = {
  getAll: (params?: {
    skip?: number
    limit?: number
    search?: string
    is_admin?: boolean
    is_active?: boolean
  }) => adminApi.get('/admin/users/', { params }),

  getById: (id: number) => adminApi.get(`/admin/users/${id}`),

  toggleAdmin: (id: number) => 
    adminApi.patch(`/admin/users/${id}/toggle-admin`),

  toggleActive: (id: number) => 
    adminApi.patch(`/admin/users/${id}/toggle-active`),

  getStats: () => adminApi.get('/admin/users/stats/summary'),
}
