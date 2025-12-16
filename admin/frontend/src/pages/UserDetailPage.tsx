import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Users, 
  Mail, 
  Phone, 
  Calendar,
  Shield,
  ShieldCheck,
  UserCheck,
  UserX,
  Package,
  AlertCircle
} from 'lucide-react'
import { adminUsersAPI, adminOrdersAPI } from '../services/api'
import toast from 'react-hot-toast'

export const UserDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: user, isLoading, error } = useQuery(
    ['admin-user', id],
    () => adminUsersAPI.getById(Number(id)),
    {
      select: (response) => response.data,
      enabled: !!id,
      onError: () => {
        toast.error('Failed to load user details')
      }
    }
  )

  const { data: userOrders } = useQuery(
    ['admin-user-orders', id],
    () => adminOrdersAPI.getAll({ search: user?.email }),
    {
      select: (response) => response.data,
      enabled: !!user?.email,
    }
  )

  const toggleAdminMutation = useMutation(
    () => adminUsersAPI.toggleAdmin(Number(id!)),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-user', id])
        toast.success('User admin status updated')
      },
      onError: () => {
        toast.error('Failed to update admin status')
      }
    }
  )

  const toggleActiveMutation = useMutation(
    () => adminUsersAPI.toggleActive(Number(id!)),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-user', id])
        toast.success('User active status updated')
      },
      onError: () => {
        toast.error('Failed to update active status')
      }
    }
  )

  const handleToggleAdmin = () => {
    if (window.confirm(`Are you sure you want to ${user?.is_admin ? 'remove admin privileges from' : 'grant admin privileges to'} this user?`)) {
      toggleAdminMutation.mutate()
    }
  }

  const handleToggleActive = () => {
    if (window.confirm(`Are you sure you want to ${user?.is_active ? 'deactivate' : 'activate'} this user?`)) {
      toggleActiveMutation.mutate()
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">User not found</h3>
        <p className="text-gray-600 mb-4">The user you're looking for doesn't exist.</p>
        <button
          onClick={() => navigate('/users')}
          className="btn-primary"
        >
          Back to Users
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/users')}
            className="text-gray-400 hover:text-gray-600"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {user.first_name && user.last_name 
                ? `${user.first_name} ${user.last_name}`
                : user.email
              }
            </h1>
            <p className="text-gray-600">User details and management</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {user.is_superadmin && (
            <span className="px-3 py-1 bg-red-100 text-red-800 text-sm font-medium rounded-full">
              Super Admin
            </span>
          )}
          {user.is_admin && !user.is_superadmin && (
            <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
              Admin
            </span>
          )}
          {!user.is_active && (
            <span className="px-3 py-1 bg-gray-100 text-gray-800 text-sm font-medium rounded-full">
              Inactive
            </span>
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Information */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-2 space-y-6"
        >
          {/* Basic Information */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center">
                  <Mail className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium text-gray-900">{user.email}</p>
                  </div>
                </div>
                
                {user.mobile && (
                  <div className="flex items-center">
                    <Phone className="h-5 w-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Mobile</p>
                      <p className="font-medium text-gray-900">{user.mobile}</p>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center">
                  <Shield className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm text-gray-500">Role</p>
                    <p className="font-medium text-gray-900">
                      {user.is_superadmin ? 'Super Admin' : user.is_admin ? 'Admin' : 'Regular User'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <UserCheck className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <p className="font-medium text-gray-900">
                      {user.is_active ? 'Active' : 'Inactive'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* User's Orders */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Orders</h2>
            {userOrders && userOrders.length > 0 ? (
              <div className="space-y-3">
                {userOrders.slice(0, 5).map((order: any) => (
                  <div key={order.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Package className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-900">Order #{order.id}</p>
                        <p className="text-sm text-gray-500">
                          ${order.total_cost_dollars?.toFixed(2) || '0.00'} • {order.count_wash_press} wash & press • {order.count_dry_clean} dry clean
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                      order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {order.status.split('_').map((word: string) => 
                        word.charAt(0).toUpperCase() + word.slice(1)
                      ).join(' ')}
                    </span>
                  </div>
                ))}
                {userOrders.length > 5 && (
                  <p className="text-sm text-gray-500 text-center">
                    And {userOrders.length - 5} more orders...
                  </p>
                )}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No orders found for this user.</p>
            )}
          </div>
        </motion.div>

        {/* Management Actions */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="space-y-6"
        >
          {/* User Management */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">User Management</h2>
            <div className="space-y-3">
              {!user.is_superadmin && (
                <button
                  onClick={handleToggleAdmin}
                  disabled={toggleAdminMutation.isLoading}
                  className={`w-full text-sm px-4 py-2 rounded-lg transition-colors ${
                    user.is_admin 
                      ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                      : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  } disabled:opacity-50`}
                >
                  {toggleAdminMutation.isLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                      Updating...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      {user.is_admin ? <ShieldCheck className="h-4 w-4 mr-2" /> : <Shield className="h-4 w-4 mr-2" />}
                      {user.is_admin ? 'Remove Admin' : 'Make Admin'}
                    </div>
                  )}
                </button>
              )}
              
              <button
                onClick={handleToggleActive}
                disabled={toggleActiveMutation.isLoading}
                className={`w-full text-sm px-4 py-2 rounded-lg transition-colors ${
                  user.is_active 
                    ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                } disabled:opacity-50`}
              >
                {toggleActiveMutation.isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                    Updating...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    {user.is_active ? <UserX className="h-4 w-4 mr-2" /> : <UserCheck className="h-4 w-4 mr-2" />}
                    {user.is_active ? 'Deactivate User' : 'Activate User'}
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* User Stats */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">User Statistics</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total Orders:</span>
                <span className="font-medium text-gray-900">{userOrders?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Account Status:</span>
                <span className={`font-medium ${user.is_active ? 'text-green-600' : 'text-red-600'}`}>
                  {user.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Role Level:</span>
                <span className="font-medium text-gray-900">
                  {user.is_superadmin ? 'Super Admin' : user.is_admin ? 'Admin' : 'User'}
                </span>
              </div>
            </div>
          </div>

          {/* Account Information */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h2>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-gray-600">User ID:</span>
                <p className="font-medium text-gray-900">#{user.id}</p>
              </div>
              <div>
                <span className="text-gray-600">Email Verified:</span>
                <p className="font-medium text-gray-900">Yes</p>
              </div>
              <div>
                <span className="text-gray-600">Account Type:</span>
                <p className="font-medium text-gray-900">
                  {user.is_superadmin ? 'Super Administrator' : 
                   user.is_admin ? 'Administrator' : 'Regular User'}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
