import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from 'react-query'
import { ordersAPI } from '../services/api'
import { motion } from 'framer-motion'
import { 
  Package, 
  Plus, 
  Clock, 
  CheckCircle, 
  Truck, 
  Sparkles,
  Search,
  Filter,
  ArrowRight,
  RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'

export const OrdersPage: React.FC = () => {
  const [page, setPage] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const limit = 10

  const { data: ordersData, isLoading, refetch } = useQuery(
    ['user-orders', page, statusFilter],
    () => ordersAPI.getAll(page * limit, limit),
    {
      select: (response) => response.data,
      onError: () => {
        toast.error('Failed to load orders')
      }
    }
  )

  const orders = ordersData || []
  const hasMore = orders.length === limit

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting_for_acceptance':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'on_the_way_to_pickup':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'picked_up':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'washing':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'packing':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'delivered':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'waiting_for_acceptance':
        return <Clock className="w-4 h-4" />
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

  const filteredOrders = orders.filter((order: any) => {
    const matchesSearch = order.id.toString().includes(searchTerm) ||
                        order.status.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'waiting_for_acceptance', label: 'Waiting for Acceptance' },
    { value: 'on_the_way_to_pickup', label: 'On the Way to Pickup' },
    { value: 'picked_up', label: 'Picked Up' },
    { value: 'washing', label: 'Washing' },
    { value: 'packing', label: 'Packing' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' }
  ]

  return (
    <div className="min-h-screen gradient-bg py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">My Orders</h1>
              <p className="text-gray-600">Track and manage your laundry orders</p>
            </div>
            <div className="mt-4 sm:mt-0">
              <Link
                to="/orders/create"
                className="btn-primary inline-flex items-center"
              >
                <Plus className="w-5 h-5 mr-2" />
                New Order
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="card mb-8"
        >
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search orders by ID or status..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div className="sm:w-64">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Filter className="h-5 w-5 text-gray-400" />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field pl-10"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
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

        {/* Orders List */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="card animate-pulse">
                  <div className="h-24 bg-gray-200 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : filteredOrders.length > 0 ? (
            <div className="space-y-4">
              {filteredOrders.map((order: any) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="card hover:shadow-lg transition-shadow duration-200"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <Package className="w-6 h-6 text-gray-400" />
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              Order #{order.id}
                            </h3>
                            <p className="text-sm text-gray-500">
                              Created {new Date(order.created_at).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-2 border ${getStatusColor(order.status)}`}>
                          {getStatusIcon(order.status)}
                          <span>{formatStatus(order.status)}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-sm text-gray-600">Distance</p>
                          <p className="font-semibold text-gray-900">{order.distance_km} km</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-sm text-gray-600">Wash & Press</p>
                          <p className="font-semibold text-gray-900">{order.count_wash_press} items</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-sm text-gray-600">Dry Clean</p>
                          <p className="font-semibold text-gray-900">{order.count_dry_clean} items</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-sm text-gray-600">Total Cost</p>
                          <p className="font-semibold text-gray-900">${order.total_cost_dollars?.toFixed(2) || '0.00'}</p>
                        </div>
                      </div>

                      {order.scheduled_pickup_at && (
                        <div className="mb-2">
                          <p className="text-sm text-gray-600">
                            <strong>Scheduled Pickup:</strong> {new Date(order.scheduled_pickup_at).toLocaleString()}
                          </p>
                        </div>
                      )}
                      
                      {order.scheduled_delivery_at && (
                        <div className="mb-2">
                          <p className="text-sm text-gray-600">
                            <strong>Scheduled Delivery:</strong> {new Date(order.scheduled_delivery_at).toLocaleString()}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 lg:mt-0 lg:ml-6">
                      <Link
                        to={`/orders/${order.id}`}
                        className="btn-outline inline-flex items-center"
                      >
                        View Details
                        <ArrowRight className="w-4 h-4 ml-2" />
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
              <Package className="w-24 h-24 text-gray-300 mx-auto mb-6" />
              <h3 className="text-2xl font-semibold text-gray-900 mb-2">No orders found</h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || statusFilter !== 'all' 
                  ? 'No orders match your current filters'
                  : 'You haven\'t created any orders yet'
                }
              </p>
              <Link
                to="/orders/create"
                className="btn-primary"
              >
                Create Your First Order
              </Link>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
