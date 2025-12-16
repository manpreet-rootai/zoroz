import React from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from 'react-query'
import { ordersAPI } from '../services/api'
import { motion } from 'framer-motion'
import { 
  Package, 
  Clock, 
  CheckCircle, 
  Truck, 
  Sparkles,
  MapPin,
  Calendar,
  ArrowLeft,
  RefreshCw,
  X
} from 'lucide-react'
import toast from 'react-hot-toast'

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const orderId = parseInt(id!)

  const { data: order, isLoading, refetch } = useQuery(
    ['order', orderId],
    () => ordersAPI.getById(orderId),
    {
      select: (response) => response.data,
      onError: () => {
        toast.error('Failed to load order details')
        navigate('/orders')
      }
    }
  )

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
        return <Clock className="w-5 h-5" />
      case 'on_the_way_to_pickup':
        return <Truck className="w-5 h-5" />
      case 'picked_up':
        return <Package className="w-5 h-5" />
      case 'washing':
        return <Sparkles className="w-5 h-5" />
      case 'packing':
        return <Package className="w-5 h-5" />
      case 'delivered':
        return <CheckCircle className="w-5 h-5" />
      case 'cancelled':
        return <X className="w-5 h-5" />
      default:
        return <Clock className="w-5 h-5" />
    }
  }

  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ')
  }

  const getStatusDescription = (status: string) => {
    switch (status) {
      case 'waiting_for_acceptance':
        return 'Your order has been received and is waiting for admin acceptance'
      case 'on_the_way_to_pickup':
        return 'Our driver is on the way to pick up your laundry'
      case 'picked_up':
        return 'Your laundry has been picked up and is being transported to our facility'
      case 'washing':
        return 'Your laundry is being professionally cleaned'
      case 'packing':
        return 'Your clean laundry is being carefully packed for delivery'
      case 'delivered':
        return 'Your laundry has been delivered successfully'
      case 'cancelled':
        return 'This order has been cancelled'
      default:
        return 'Order status is being updated'
    }
  }

  const canCancel = order?.status === 'waiting_for_acceptance' || order?.status === 'on_the_way_to_pickup'

  const handleCancel = async () => {
    if (!canCancel) return
    
    try {
      await ordersAPI.cancel(orderId)
      toast.success('Order cancelled successfully')
      refetch()
    } catch (error: any) {
      toast.error('Failed to cancel order')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-primary-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Order Not Found</h2>
          <p className="text-gray-600 mb-4">The order you're looking for doesn't exist or you don't have access to it.</p>
          <Link to="/orders" className="btn-primary">
            Back to Orders
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/orders')}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Order #{order.id}</h1>
                <p className="text-gray-600">Created {new Date(order.created_at).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => refetch()}
                className="text-gray-600 hover:text-gray-900"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
              <span className={`px-4 py-2 rounded-full text-sm font-medium flex items-center space-x-2 border ${getStatusColor(order.status)}`}>
                {getStatusIcon(order.status)}
                <span>{formatStatus(order.status)}</span>
              </span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Details */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Status Card */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status</h3>
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getStatusColor(order.status)}`}>
                    {getStatusIcon(order.status)}
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 mb-1">
                    {formatStatus(order.status)}
                  </h4>
                  <p className="text-gray-600">
                    {getStatusDescription(order.status)}
                  </p>
                </div>
              </div>
            </div>

            {/* Service Details */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Service Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Distance</label>
                    <p className="text-lg font-semibold text-gray-900">{order.distance_km} km</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Wash & Press Items</label>
                    <p className="text-lg font-semibold text-gray-900">{order.count_wash_press}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Dry Clean Items</label>
                    <p className="text-lg font-semibold text-gray-900">{order.count_dry_clean}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Delivery Cost</label>
                    <p className="text-lg font-semibold text-gray-900">${order.delivery_cost_dollars?.toFixed(2) || '0.00'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Wash & Press Cost</label>
                    <p className="text-lg font-semibold text-gray-900">${order.wash_press_cost_dollars?.toFixed(2) || '0.00'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Dry Clean Cost</label>
                    <p className="text-lg font-semibold text-gray-900">${order.dry_clean_cost_dollars?.toFixed(2) || '0.00'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Scheduling */}
            {(order.scheduled_pickup_at || order.scheduled_delivery_at) && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Calendar className="w-5 h-5 mr-2 text-primary-600" />
                  Scheduling
                </h3>
                <div className="space-y-4">
                  {order.scheduled_pickup_at && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Scheduled Pickup</label>
                      <p className="text-lg font-semibold text-gray-900">
                        {new Date(order.scheduled_pickup_at).toLocaleString()}
                      </p>
                    </div>
                  )}
                  {order.scheduled_delivery_at && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Scheduled Delivery</label>
                      <p className="text-lg font-semibold text-gray-900">
                        {new Date(order.scheduled_delivery_at).toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Actions */}
            {canCancel && (
              <div className="card bg-red-50 border-red-200">
                <h3 className="text-lg font-semibold text-red-900 mb-4">Danger Zone</h3>
                <p className="text-red-700 mb-4">
                  You can cancel this order since it hasn't been picked up yet.
                </p>
                <button
                  onClick={handleCancel}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
                >
                  Cancel Order
                </button>
              </div>
            )}
          </motion.div>

          {/* Order Summary */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-6"
          >
            {/* Total Cost */}
            <div className="card bg-gradient-to-br from-primary-50 to-secondary-50 border-2 border-primary-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery</span>
                  <span className="font-semibold">${order.delivery_cost_dollars?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Wash & Press</span>
                  <span className="font-semibold">${order.wash_press_cost_dollars?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Dry Clean</span>
                  <span className="font-semibold">${order.dry_clean_cost_dollars?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="border-t border-gray-300 pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-gray-900">Total</span>
                    <span className="text-2xl font-bold text-primary-600">
                      ${order.total_cost_dollars?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Info */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Information</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-600">Order ID:</span>
                  <p className="font-semibold text-gray-900">#{order.id}</p>
                </div>
                <div>
                  <span className="text-gray-600">Created:</span>
                  <p className="font-semibold text-gray-900">
                    {new Date(order.created_at).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600">Status:</span>
                  <p className="font-semibold text-gray-900">{formatStatus(order.status)}</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/orders"
                  className="w-full btn-outline text-center block"
                >
                  Back to Orders
                </Link>
                <Link
                  to="/orders/create"
                  className="w-full btn-primary text-center block"
                >
                  Create New Order
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
