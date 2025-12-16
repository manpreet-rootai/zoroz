import React from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from 'react-query'
import { useAuth } from '../contexts/AuthContext'
import { ordersAPI } from '../services/api'
import { motion } from 'framer-motion'
import { 
  Package, 
  Plus, 
  Clock, 
  CheckCircle, 
  Truck, 
  Sparkles,
  MapPin,
  Calculator,
  ArrowRight,
  RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'

export const DashboardPage: React.FC = () => {
  const { user } = useAuth()

  const { data: orders, isLoading, refetch } = useQuery(
    'user-orders',
    () => ordersAPI.getAll(0, 5),
    {
      select: (response) => response.data,
      onError: () => {
        toast.error('Failed to load orders')
      }
    }
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'on_the_way_to_pickup':
        return 'bg-blue-100 text-blue-800'
      case 'picked_up':
        return 'bg-yellow-100 text-yellow-800'
      case 'washing':
        return 'bg-purple-100 text-purple-800'
      case 'packing':
        return 'bg-orange-100 text-orange-800'
      case 'delivered':
        return 'bg-green-100 text-green-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'on_the_way_to_pickup':
        return <Truck className="w-4 h-4" />
      case 'picked_up':
        return <Package className="w-4 h-4" />
      case 'washing':
        return <Sparkles className="w-4 h-4" />
      case 'packing':
        return <Package className="w-4 h-4" />
      case 'delivered':
        return <CheckCircle className="w-4 h-4" />
      case 'cancelled':
        return <Clock className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ')
  }

  const quickActions = [
    {
      title: 'New Order',
      description: 'Create a new laundry order',
      icon: <Plus className="w-8 h-8" />,
      link: '/orders/create',
      color: 'bg-primary-600 hover:bg-primary-700'
    },
    {
      title: 'Price Calculator',
      description: 'Calculate service costs',
      icon: <Calculator className="w-8 h-8" />,
      link: '/pricing',
      color: 'bg-secondary-600 hover:bg-secondary-700'
    },
    {
      title: 'Manage Addresses',
      description: 'Update your addresses',
      icon: <MapPin className="w-8 h-8" />,
      link: '/addresses',
      color: 'bg-green-600 hover:bg-green-700'
    }
  ]

  return (
    <div className="min-h-screen gradient-bg py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.first_name || 'there'}! 👋
          </h1>
          <p className="text-gray-600">
            Manage your laundry orders and track their progress
          </p>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="mb-8"
        >
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {quickActions.map((action, index) => (
              <Link
                key={index}
                to={action.link}
                className={`${action.color} text-white rounded-xl p-6 hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="text-white">
                    {action.icon}
                  </div>
                  <ArrowRight className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{action.title}</h3>
                <p className="text-white/90 text-sm">{action.description}</p>
              </Link>
            ))}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Orders */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="lg:col-span-2"
          >
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Recent Orders</h2>
                <button
                  onClick={() => refetch()}
                  disabled={isLoading}
                  className="text-primary-600 hover:text-primary-700 disabled:opacity-50"
                >
                  <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-20 bg-gray-200 rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : orders && orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.map((order: any) => (
                    <div
                      key={order.id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <Package className="w-5 h-5 text-gray-400" />
                          <span className="font-semibold text-gray-900">Order #{order.id}</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${getStatusColor(order.status)}`}>
                          {getStatusIcon(order.status)}
                          <span>{formatStatus(order.status)}</span>
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 mb-2">
                        <div>
                          <span className="font-medium">Distance:</span> {order.distance_km} km
                        </div>
                        <div>
                          <span className="font-medium">Wash & Press:</span> {order.count_wash_press}
                        </div>
                        <div>
                          <span className="font-medium">Dry Clean:</span> {order.count_dry_clean}
                        </div>
                        <div>
                          <span className="font-medium">Total:</span> ${order.total_cost_dollars?.toFixed(2) || '0.00'}
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500">
                          Created: {new Date(order.created_at).toLocaleDateString()}
                        </span>
                        <Link
                          to={`/orders/${order.id}`}
                          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                        >
                          View Details →
                        </Link>
                      </div>
                    </div>
                  ))}
                  
                  <div className="text-center pt-4">
                    <Link
                      to="/orders"
                      className="text-primary-600 hover:text-primary-700 font-medium"
                    >
                      View All Orders →
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No orders yet</h3>
                  <p className="text-gray-600 mb-4">Create your first order to get started</p>
                  <Link
                    to="/orders/create"
                    className="btn-primary"
                  >
                    Create Order
                  </Link>
                </div>
              )}
            </div>
          </motion.div>

          {/* Stats & Info */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="space-y-6"
          >
            {/* User Info */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Info</h3>
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-gray-600">Name:</span>
                  <p className="font-medium text-gray-900">
                    {user?.first_name && user?.last_name 
                      ? `${user.first_name} ${user.last_name}`
                      : user?.first_name || 'Not provided'
                    }
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Email:</span>
                  <p className="font-medium text-gray-900">{user?.email}</p>
                </div>
                {user?.mobile && (
                  <div>
                    <span className="text-sm text-gray-600">Mobile:</span>
                    <p className="font-medium text-gray-900">{user.mobile}</p>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <Link
                  to="/profile"
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  Edit Profile →
                </Link>
              </div>
            </div>

            {/* Service Info */}
            <div className="card bg-gradient-to-br from-primary-50 to-secondary-50">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Service Hours</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Mon - Fri:</span>
                  <span className="font-medium">8:00 AM - 8:00 PM</span>
                </div>
                <div className="flex justify-between">
                  <span>Saturday:</span>
                  <span className="font-medium">9:00 AM - 6:00 PM</span>
                </div>
                <div className="flex justify-between">
                  <span>Sunday:</span>
                  <span className="font-medium">10:00 AM - 4:00 PM</span>
                </div>
              </div>
            </div>

            {/* Pricing Quick Reference */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Pricing</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery:</span>
                  <span className="font-medium">$0.12/km</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Wash & Press:</span>
                  <span className="font-medium">$0.60/item</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Dry Clean:</span>
                  <span className="font-medium">$0.80/item</span>
                </div>
              </div>
              <div className="mt-4">
                <Link
                  to="/pricing"
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  Full Calculator →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
