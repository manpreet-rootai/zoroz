import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { adminAPI } from '../services/api'
import toast from 'react-hot-toast'

interface AdminUser {
  id: number
  email: string
  first_name?: string
  last_name?: string
  mobile?: string
  is_admin: boolean
  is_superadmin: boolean
}

interface AuthContextType {
  user: AdminUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
  refreshUser: () => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)

  const isAuthenticated = !!user

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await adminAPI.login(email, password)
      const { access_token, refresh_token } = response.data
      
      localStorage.setItem('admin_access_token', access_token)
      localStorage.setItem('admin_refresh_token', refresh_token)
      
      // Fetch user data
      await refreshUser()
      
      toast.success('Welcome to Admin Portal!')
      return true
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Login failed'
      toast.error(message)
      return false
    }
  }

  const logout = () => {
    localStorage.removeItem('admin_access_token')
    localStorage.removeItem('admin_refresh_token')
    setUser(null)
    toast.success('Logged out successfully')
  }

  const refreshUser = async () => {
    try {
      const response = await adminAPI.getMe()
      setUser(response.data)
    } catch (error) {
      console.error('Failed to fetch admin user data:', error)
      setUser(null)
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('admin_access_token')
      if (token) {
        try {
          await refreshUser()
        } catch (error) {
          localStorage.removeItem('admin_access_token')
          localStorage.removeItem('admin_refresh_token')
        }
      }
      setLoading(false)
    }

    initAuth()
  }, [])

  const value: AuthContextType = {
    user,
    loading,
    login,
    logout,
    refreshUser,
    isAuthenticated,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
