import axios from 'axios'

const API_BASE_URL = '/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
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
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken
          })

          const { access_token, refresh_token } = response.data
          localStorage.setItem('access_token', access_token)
          localStorage.setItem('refresh_token', refresh_token)

          // Retry the original request
          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  register: (data: {
    email: string
    password: string
    first_name?: string
    last_name?: string
    mobile?: string
  }) => api.post('/auth/register', data),

  login: (data: { username: string; password: string }) => 
    api.post('/auth/login', new URLSearchParams(data), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }),

  refresh: (refreshToken: string) => 
    api.post('/auth/refresh', { refresh_token: refreshToken }),

  requestPasswordReset: (email: string) => 
    api.post('/auth/password/request-reset', { email }),

  verifyOTP: (email: string, otp_code: string) => 
    api.post('/auth/password/verify-otp', { email, otp_code }),

  resetPassword: (email: string, otp_code: string, new_password: string) => 
    api.post('/auth/password/reset', { email, otp_code, new_password }),

  // V2 flows
  requestPasswordResetV2: (email: string) =>
    api.post('/auth/password/v2/request', { email }),

  verifyOTPV2: (email: string, otp_code: string) =>
    api.post('/auth/password/v2/verify', { email, otp_code }),

  resetPasswordV2: (email: string, otp_code: string, new_password: string) =>
    api.post('/auth/password/v2/complete', { email, otp_code, new_password }),

  changePassword: (old_password: string, new_password: string) => 
    api.post('/auth/change-password', { old_password, new_password }),
}

export const locationAPI = {
  radarDistance: (user_lat: number, user_lng: number) =>
    api.post('/location/radar/distance', { user_lat, user_lng }),
  reverseAddress: (lat: number, lng: number) =>
    api.post('/location/radar/reverse', { lat, lng }),
}

// Users API
export const usersAPI = {
  getMe: () => api.get('/users/me'),
}

// Pricing API
export const pricingAPI = {
  getQuote: (data: {
    distance_km: number
    count_wash_press: number
    count_dry_clean: number
  }) => api.post('/pricing/quote', data),
}

// Orders API
export const ordersAPI = {
  create: (data: {
    distance_km: number
    count_wash_press: number
    count_dry_clean: number
    scheduled_pickup_at?: string
    scheduled_delivery_at?: string
  }) => api.post('/orders/', data),

  getAll: (skip = 0, limit = 20) => 
    api.get(`/orders/?skip=${skip}&limit=${limit}`),

  getById: (id: number) => api.get(`/orders/${id}`),

  updateStatus: (id: number, status: string) => 
    api.patch(`/orders/${id}/status?status_value=${status}`),

  cancel: (id: number) => api.post(`/orders/${id}/cancel`),
}

// Addresses API
export const addressesAPI = {
  create: (data: {
    line1: string
    line2?: string
    city: string
    state?: string
    postal_code?: string
    country?: string
    is_default?: boolean
  }) => api.post('/addresses/', data),

  getAll: (skip = 0, limit = 50) => 
    api.get(`/addresses/?skip=${skip}&limit=${limit}`),

  update: (id: number, data: {
    line1: string
    line2?: string
    city: string
    state?: string
    postal_code?: string
    country?: string
    is_default?: boolean
  }) => api.patch(`/addresses/${id}`, data),

  delete: (id: number) => api.delete(`/addresses/${id}`),
}
