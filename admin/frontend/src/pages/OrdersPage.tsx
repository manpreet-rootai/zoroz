import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Package, 
  Search, 
  Filter, 
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  ArrowRight,
  Eye
} from 'lucide-react'
import { adminOrdersAPI } from '../services/api'
import toast from 'react-hot-toast'

export const OrdersPage: React.FC = () => {
  const [page, setPage] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const limit = 20

  const queryClient = useQueryClient()

  const { data: ordersData, isLoading, refetch } = useQuery(
    ['admin-orders', page, statusFilter, searchTerm],
    () => adminOrdersAPI.getAll({
      skip: page * limit,
      limit,
      status: statusFilter || undefined,
      search: searchTerm || undefined,
    }),
    {
      select: (response) => response.data,
      onError: () => {
        toast.error('Failed to load orders')
      }
    }
  )

  const acceptOrderMutation = useMutation(
    (orderId: number) => adminOrdersAPI.acceptOrder(orderId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-orders'])
        toast.success('Order accepted successfully')
      },
      onError: () => {
        toast.error('Failed to accept order')
      }
    }
  )

  const updateStatusMutation = useMutation(
    ({ orderId, status, note }: { orderId: number; status: string; note?: string }) => 
      adminOrdersAPI.updateStatus(orderId, status, note),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-orders'])
        toast.success('Order status updated successfully')
      },
      onError: () => {
        toast.error('Failed to update order status')
      }
    }
  )

  const orders = ordersData || []
  const hasMore = orders.length === limit

  const getStatusColor = (status: string) => {
    switch (status) {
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
      case 'on_the_way_to_pickup':
        return <Clock className="w-4 h-4" />
      case 'picked_up':
        return <Package className="w-4 h-4" />
      case 'washing':
        return <RefreshCw className="w-4 h-4" />
      case 'packing':
        return <Package className="w-4 h-4" />
      case 'delivered':
        return <CheckCircle className="w-4 h-4" />
      case 'cancelled':
        return <AlertCircle className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ')
  }

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'on_the_way_to_pickup', label: 'On the Way to Pickup' },
    { value: 'picked_up', label: 'Picked Up' },
    { value: 'washing', label: 'Washing' },
    { value: 'packing', label: 'Packing' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' }
  ]

  const handleAcceptOrder = (orderId: number) => {
    if (window.confirm('Are you sure you want to accept this order?')) {
      acceptOrderMutation.mutate(orderId)
    }
  }

  const handleStatusUpdate = (orderId: number, newStatus: string) => {
    if (window.confirm(`Are you sure you want to change status to ${formatStatus(newStatus)}?`)) {
      updateStatusMutation.mutate({ orderId, status: newStatus })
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
        <h1 className="text-3xl font-bold text-gray-900">Orders Management</h1>
        <p className="text-gray-600">Manage and track all customer orders</p>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="card"
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search orders by ID, customer email, or name..."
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
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-24 bg-gray-200 rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order: any) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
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

                  <div className="mt-4 lg:mt-0 lg:ml-6 flex flex-wrap gap-2">
                    {order.status === 'on_the_way_to_pickup' && (
                      <button
                        onClick={() => handleAcceptOrder(order.id)}
                        disabled={acceptOrderMutation.isLoading}
                        className="btn-primary text-sm disabled:opacity-50"
                      >
                        Accept Order
                      </button>
                    )}
                    
                    {order.status === 'picked_up' && (
                      <button
                        onClick={() => handleStatusUpdate(order.id, 'washing')}
                        disabled={updateStatusMutation.isLoading}
                        className="btn-secondary text-sm disabled:opacity-50"
                      >
                        Start Washing
                      </button>
                    )}
                    
                    {order.status === 'washing' && (
                      <button
                        onClick={() => handleStatusUpdate(order.id, 'packing')}
                        disabled={updateStatusMutation.isLoading}
                        className="btn-secondary text-sm disabled:opacity-50"
                      >
                        Start Packing
                      </button>
                    )}
                    
                    {order.status === 'packing' && (
                      <button
                        onClick={() => handleStatusUpdate(order.id, 'delivered')}
                        disabled={updateStatusMutation.isLoading}
                        className="btn-primary text-sm disabled:opacity-50"
                      >
                        Mark Delivered
                      </button>
                    )}

                    <Link
                      to={`/orders/${order.id}`}
                      className="btn-outline text-sm inline-flex items-center"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View Details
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
              {searchTerm || statusFilter 
                ? 'No orders match your current filters'
                : 'No orders have been created yet'
              }
            </p>
            {(searchTerm || statusFilter) && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setStatusFilter('')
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
