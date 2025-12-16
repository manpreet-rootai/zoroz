import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { authAPI, usersAPI } from '../services/api'
import toast from 'react-hot-toast'

interface User {
  id: number
  email: string
  first_name?: string
  last_name?: string
  mobile?: string
  is_admin?: boolean
  is_superadmin?: boolean
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<boolean>
  register: (data: {
    email: string
    password: string
    first_name?: string
    last_name?: string
    mobile?: string
  }) => Promise<boolean>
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
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const isAuthenticated = !!user

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await authAPI.login({ username: email, password })
      const { access_token, refresh_token } = response.data
      
      localStorage.setItem('access_token', access_token)
      localStorage.setItem('refresh_token', refresh_token)
      
      // Fetch user data
      await refreshUser()
      
      toast.success('Welcome back!')
      return true
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Login failed'
      toast.error(message)
      return false
    }
  }

  const register = async (data: {
    email: string
    password: string
    first_name?: string
    last_name?: string
    mobile?: string
  }): Promise<boolean> => {
    try {
      await authAPI.register(data)
      toast.success('Account created successfully! Please log in.')
      return true
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Registration failed'
      toast.error(message)
      return false
    }
  }

  const logout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    setUser(null)
    toast.success('Logged out successfully')
  }

  const refreshUser = async () => {
    try {
      const response = await usersAPI.getMe()
      setUser(response.data)
    } catch (error) {
      console.error('Failed to fetch user data:', error)
      setUser(null)
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('access_token')
      if (token) {
        try {
          await refreshUser()
        } catch (error) {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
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
    register,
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
