import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Package, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  RefreshCw,
  User,
  MapPin,
  DollarSign,
  Calendar
} from 'lucide-react'
import { adminOrdersAPI } from '../services/api'
import toast from 'react-hot-toast'

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [newStatus, setNewStatus] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [showDeclineModal, setShowDeclineModal] = useState(false)
  const [declineReason, setDeclineReason] = useState('')

  const { data: order, isLoading, error } = useQuery(
    ['admin-order', id],
    () => adminOrdersAPI.getById(Number(id)),
    {
      select: (response) => response.data,
      enabled: !!id,
      onError: () => {
        toast.error('Failed to load order details')
      }
    }
  )

  const { data: events } = useQuery(
    ['admin-order-events', id],
    () => adminOrdersAPI.getEvents(Number(id)),
    {
      select: (response) => response.data.events,
      enabled: !!id,
    }
  )

  const updateStatusMutation = useMutation(
    ({ status, note }: { status: string; note?: string }) => 
      adminOrdersAPI.updateStatus(Number(id!), status, note),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-order', id])
        queryClient.invalidateQueries(['admin-order-events', id])
        setNewStatus('')
        setStatusNote('')
        toast.success('Order status updated successfully')
      },
      onError: () => {
        toast.error('Failed to update order status')
      }
    }
  )

  const declineOrderMutation = useMutation(
    (reason: string) => adminOrdersAPI.declineOrder(Number(id!), reason),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['admin-order', id])
        queryClient.invalidateQueries(['admin-order-events', id])
        setShowDeclineModal(false)
        setDeclineReason('')
        toast.success('Order declined successfully')
      },
      onError: () => {
        toast.error('Failed to decline order')
      }
    }
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting_for_acceptance':
        return 'bg-yellow-100 text-yellow-800'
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
      case 'declined':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'waiting_for_acceptance':
        return <Clock className="w-4 h-4" />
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
    { value: 'waiting_for_acceptance', label: 'Waiting for Acceptance' },
    { value: 'on_the_way_to_pickup', label: 'On the Way to Pickup' },
    { value: 'picked_up', label: 'Picked Up' },
    { value: 'washing', label: 'Washing' },
    { value: 'packing', label: 'Packing' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' }
  ]

  const handleStatusUpdate = () => {
    if (!newStatus) {
      toast.error('Please select a status')
      return
    }
    updateStatusMutation.mutate({ status: newStatus, note: statusNote })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Order not found</h3>
        <p className="text-gray-600 mb-4">The order you're looking for doesn't exist.</p>
        <button
          onClick={() => navigate('/orders')}
          className="btn-primary"
        >
          Back to Orders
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
            onClick={() => navigate('/orders')}
            className="text-gray-400 hover:text-gray-600"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Order #{order.id}</h1>
            <p className="text-gray-600">Order details and management</p>
          </div>
        </div>
        <span className={`px-4 py-2 rounded-full text-sm font-medium flex items-center space-x-2 ${getStatusColor(order.status)}`}>
          {getStatusIcon(order.status)}
          <span>{formatStatus(order.status)}</span>
        </span>
      </motion.div>

      {/* Decline Reason Display */}
      {order.status === 'declined' && order.decline_reason && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6"
        >
          <div className="flex items-start space-x-3">
            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Order Declined</h3>
              <p className="text-sm text-red-700 mt-1">{order.decline_reason}</p>
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Details */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-2 space-y-6"
        >
          {/* Order Information */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Service Details</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Distance:</span>
                    <span className="font-medium">{order.distance_km} km</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Wash & Press:</span>
                    <span className="font-medium">{order.count_wash_press} items</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Dry Clean:</span>
                    <span className="font-medium">{order.count_dry_clean} items</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Pricing</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Delivery:</span>
                    <span className="font-medium">${order.delivery_cost_dollars?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Wash & Press:</span>
                    <span className="font-medium">${order.wash_press_cost_dollars?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Dry Clean:</span>
                    <span className="font-medium">${order.dry_clean_cost_dollars?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="font-semibold text-gray-900">Total:</span>
                    <span className="font-bold text-lg text-primary-600">${order.total_cost_dollars?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Scheduling */}
          {(order.scheduled_pickup_at || order.scheduled_delivery_at) && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Scheduling
              </h2>
              <div className="space-y-3">
                {order.scheduled_pickup_at && (
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <span className="text-sm font-medium text-blue-900">Scheduled Pickup:</span>
                    <span className="text-sm text-blue-700">
                      {new Date(order.scheduled_pickup_at).toLocaleString()}
                    </span>
                  </div>
                )}
                {order.scheduled_delivery_at && (
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <span className="text-sm font-medium text-green-900">Scheduled Delivery:</span>
                    <span className="text-sm text-green-700">
                      {new Date(order.scheduled_delivery_at).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Order Events Timeline */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Timeline</h2>
            {events && events.length > 0 ? (
              <div className="space-y-4">
                {events.map((event: any, index: number) => (
                  <div key={event.id} className="flex items-start space-x-3">
                    <div className={`p-2 rounded-full ${getStatusColor(event.status)}`}>
                      {getStatusIcon(event.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {formatStatus(event.status)}
                      </p>
                      {event.note && (
                        <p className="text-sm text-gray-600">{event.note}</p>
                      )}
                      <p className="text-xs text-gray-500">
                        {new Date(event.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No events recorded yet.</p>
            )}
          </div>
        </motion.div>

        {/* Status Management */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="space-y-6"
        >
          {/* Update Status */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Update Status</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  New Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select status...</option>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Note (Optional)
                </label>
                <textarea
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  className="input-field"
                  rows={3}
                  placeholder="Add a note about this status change..."
                />
              </div>
              
              <button
                onClick={handleStatusUpdate}
                disabled={!newStatus || updateStatusMutation.isLoading}
                className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updateStatusMutation.isLoading ? (
                  <div className="flex items-center justify-center">
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Updating...
                  </div>
                ) : (
                  'Update Status'
                )}
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              {order.status === 'waiting_for_acceptance' && (
                <>
                  <button
                    onClick={() => {
                      setNewStatus('picked_up')
                      setStatusNote('Order accepted by admin')
                      handleStatusUpdate()
                    }}
                    className="w-full btn-primary text-sm"
                  >
                    Accept Order
                  </button>
                  <button
                    onClick={() => setShowDeclineModal(true)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm"
                  >
                    Decline Order
                  </button>
                </>
              )}
              
              {order.status === 'picked_up' && (
                <button
                  onClick={() => {
                    setNewStatus('washing')
                    setStatusNote('Started washing process')
                    handleStatusUpdate()
                  }}
                  className="w-full btn-secondary text-sm"
                >
                  Start Washing
                </button>
              )}
              
              {order.status === 'washing' && (
                <button
                  onClick={() => {
                    setNewStatus('packing')
                    setStatusNote('Washing completed, started packing')
                    handleStatusUpdate()
                  }}
                  className="w-full btn-secondary text-sm"
                >
                  Start Packing
                </button>
              )}
              
              {order.status === 'packing' && (
                <button
                  onClick={() => {
                    setNewStatus('delivered')
                    setStatusNote('Order delivered successfully')
                    handleStatusUpdate()
                  }}
                  className="w-full btn-primary text-sm"
                >
                  Mark Delivered
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Decline Order Modal */}
      {showDeclineModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Decline Order</h3>
            <p className="text-gray-600 mb-4">
              Please provide a reason for declining this order. This will be sent to the customer.
            </p>
            <textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Enter reason for declining the order..."
              className="w-full p-3 border border-gray-300 rounded-lg resize-none h-24 mb-4"
              minLength={10}
              maxLength={500}
            />
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowDeclineModal(false)
                  setDeclineReason('')
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (declineReason.length >= 10) {
                    declineOrderMutation.mutate(declineReason)
                  } else {
                    toast.error('Please provide a reason (at least 10 characters)')
                  }
                }}
                disabled={declineOrderMutation.isLoading || declineReason.length < 10}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg"
              >
                {declineOrderMutation.isLoading ? 'Declining...' : 'Decline Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
