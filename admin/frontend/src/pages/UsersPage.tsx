import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Users, 
  Search, 
  Filter, 
  RefreshCw,
  UserCheck,
  UserX,
  Shield,
  ShieldCheck,
  Eye,
  Mail,
  Phone
} from 'lucide-react'
import { adminUsersAPI } from '../services/api'
import toast from 'react-hot-toast'

export const UsersPage: React.FC = () => {
  const [page, setPage] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [adminFilter, setAdminFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const limit = 20

  const queryClient = useQueryClient()

  const { data: usersData, isLoading, refetch } = useQuery(
    ['admin-users', page, adminFilter, activeFilter, searchTerm],
    () => adminUsersAPI.getAll({
      skip: page * limit,
      limit,
      search: searchTerm || undefined,
      is_admin: adminFilter ? adminFilter === 'true' : undefined,
      is_active: activeFilter ? activeFilter === 'true' : undefined,
    }),
    {
      select: (response) => response.data,
      onError: () => {
        toast.error('Failed to load users')
      }
    }
  )

  const toggleAdminMutation = useMutation(
    (userId: number) => adminUsersAPI.toggleAdmin(userId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-users'])
        toast.success('User admin status updated')
      },
      onError: () => {
        toast.error('Failed to update admin status')
      }
    }
  )

  const toggleActiveMutation = useMutation(
    (userId: number) => adminUsersAPI.toggleActive(userId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-users'])
        toast.success('User active status updated')
      },
      onError: () => {
        toast.error('Failed to update active status')
      }
    }
  )

  const users = usersData || []
  const hasMore = users.length === limit

  const handleToggleAdmin = (userId: number) => {
    if (window.confirm('Are you sure you want to change this user\'s admin status?')) {
      toggleAdminMutation.mutate(userId)
    }
  }

  const handleToggleActive = (userId: number) => {
    if (window.confirm('Are you sure you want to change this user\'s active status?')) {
      toggleActiveMutation.mutate(userId)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
        <p className="text-gray-600">Manage user accounts and permissions</p>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="card"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search users by email, name, or mobile..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>
          </div>
          
          <div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Shield className="h-5 w-5 text-gray-400" />
              </div>
              <select
                value={adminFilter}
                onChange={(e) => setAdminFilter(e.target.value)}
                className="input-field pl-10"
              >
                <option value="">All Users</option>
                <option value="true">Admins Only</option>
                <option value="false">Regular Users</option>
              </select>
            </div>
          </div>
          
          <div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <UserCheck className="h-5 w-5 text-gray-400" />
              </div>
              <select
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value)}
                className="input-field pl-10"
              >
                <option value="">All Status</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>
          </div>
        </div>
        
        <div className="mt-4 flex justify-end">
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="btn-outline disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </motion.div>

      {/* Users List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-20 bg-gray-200 rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : users.length > 0 ? (
          <div className="space-y-4">
            {users.map((user: any) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="card hover:shadow-lg transition-shadow duration-200"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <div className="h-12 w-12 bg-primary-100 rounded-full flex items-center justify-center">
                        <Users className="h-6 w-6 text-primary-600" />
                      </div>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {user.first_name && user.last_name 
                            ? `${user.first_name} ${user.last_name}`
                            : user.email
                          }
                        </h3>
                        {user.is_superadmin && (
                          <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">
                            Super Admin
                          </span>
                        )}
                        {user.is_admin && !user.is_superadmin && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                            Admin
                          </span>
                        )}
                        {!user.is_active && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">
                            Inactive
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 mr-1" />
                          {user.email}
                        </div>
                        {user.mobile && (
                          <div className="flex items-center">
                            <Phone className="h-4 w-4 mr-1" />
                            {user.mobile}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleToggleAdmin(user.id)}
                      disabled={toggleAdminMutation.isLoading}
                      className={`text-sm px-3 py-1 rounded-lg transition-colors ${
                        user.is_admin 
                          ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                          : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                      } disabled:opacity-50`}
                    >
                      {user.is_admin ? 'Remove Admin' : 'Make Admin'}
                    </button>
                    
                    <button
                      onClick={() => handleToggleActive(user.id)}
                      disabled={toggleActiveMutation.isLoading}
                      className={`text-sm px-3 py-1 rounded-lg transition-colors ${
                        user.is_active 
                          ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      } disabled:opacity-50`}
                    >
                      {user.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    
                    <Link
                      to={`/users/${user.id}`}
                      className="btn-outline text-sm inline-flex items-center"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}

            {/* Pagination */}
            <div className="flex justify-center items-center space-x-4 mt-8">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-gray-600">
                Page {page + 1}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={!hasMore}
                className="btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <Users className="w-24 h-24 text-gray-300 mx-auto mb-6" />
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">No users found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || adminFilter || activeFilter
                ? 'No users match your current filters'
                : 'No users have registered yet'
              }
            </p>
            {(searchTerm || adminFilter || activeFilter) && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setAdminFilter('')
                  setActiveFilter('')
                }}
                className="btn-primary"
              >
                Clear Filters
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  )
}
