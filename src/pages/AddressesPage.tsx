import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { addressesAPI } from '../services/api'
import { motion } from 'framer-motion'
import { 
  MapPin, 
  Plus, 
  Edit, 
  Trash2, 
  Star,
  Check,
  X,
  RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Address {
  id: number
  line1: string
  line2?: string
  city: string
  state?: string
  postal_code?: string
  country: string
  is_default: boolean
  created_at: string
}

interface AddressForm {
  line1: string
  line2?: string
  city: string
  state?: string
  postal_code?: string
  country: string
  is_default: boolean
}

export const AddressesPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    setValue,
    watch
  } = useForm<AddressForm>({
    defaultValues: {
      country: 'US',
      is_default: false
    }
  })

  const isDefault = watch('is_default')

  // Fetch addresses
  const { data: addresses, isLoading, refetch } = useQuery(
    'user-addresses',
    () => addressesAPI.getAll(),
    {
      select: (response) => response.data,
      onError: () => {
        toast.error('Failed to load addresses')
      }
    }
  )

  // Create address mutation
  const createMutation = useMutation(
    (data: AddressForm) => addressesAPI.create(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('user-addresses')
        toast.success('Address created successfully')
        setIsModalOpen(false)
        reset()
      },
      onError: () => {
        toast.error('Failed to create address')
      }
    }
  )

  // Update address mutation
  const updateMutation = useMutation(
    ({ id, data }: { id: number; data: AddressForm }) => addressesAPI.update(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('user-addresses')
        toast.success('Address updated successfully')
        setIsModalOpen(false)
        setEditingAddress(null)
        reset()
      },
      onError: () => {
        toast.error('Failed to update address')
      }
    }
  )

  // Delete address mutation
  const deleteMutation = useMutation(
    (id: number) => addressesAPI.delete(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('user-addresses')
        toast.success('Address deleted successfully')
      },
      onError: () => {
        toast.error('Failed to delete address')
      }
    }
  )

  const onSubmit = (data: AddressForm) => {
    if (editingAddress) {
      updateMutation.mutate({ id: editingAddress.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = (address: Address) => {
    setEditingAddress(address)
    setValue('line1', address.line1)
    setValue('line2', address.line2 || '')
    setValue('city', address.city)
    setValue('state', address.state || '')
    setValue('postal_code', address.postal_code || '')
    setValue('country', address.country)
    setValue('is_default', address.is_default)
    setIsModalOpen(true)
  }

  const handleDelete = (id: number) => {
    if (window.confirm('Are you sure you want to delete this address?')) {
      deleteMutation.mutate(id)
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingAddress(null)
    reset()
  }

  const handleAddNew = () => {
    setEditingAddress(null)
    reset()
    setIsModalOpen(true)
  }

  return (
    <div className="min-h-screen gradient-bg py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">My Addresses</h1>
              <p className="text-gray-600">Manage your delivery addresses</p>
            </div>
            <div className="mt-4 sm:mt-0">
              <button
                onClick={handleAddNew}
                className="btn-primary inline-flex items-center"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Address
              </button>
            </div>
          </div>
        </motion.div>

        {/* Addresses Grid */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="card animate-pulse">
                  <div className="h-40 bg-gray-200 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : addresses && addresses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {addresses.map((address: Address) => (
                <motion.div
                  key={address.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className={`card relative ${address.is_default ? 'ring-2 ring-primary-500 bg-primary-50' : ''}`}
                >
                  {address.is_default && (
                    <div className="absolute -top-2 -right-2 bg-primary-600 text-white rounded-full p-1">
                      <Star className="w-4 h-4 fill-current" />
                    </div>
                  )}
                  
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-5 h-5 text-primary-600" />
                      <h3 className="font-semibold text-gray-900">
                        {address.is_default ? 'Default Address' : 'Address'}
                      </h3>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(address)}
                        className="text-gray-400 hover:text-primary-600 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(address.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600">
                    <p className="font-medium text-gray-900">{address.line1}</p>
                    {address.line2 && (
                      <p>{address.line2}</p>
                    )}
                    <p>
                      {address.city}, {address.state} {address.postal_code}
                    </p>
                    <p>{address.country}</p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-500">
                      Added {new Date(address.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <MapPin className="w-24 h-24 text-gray-300 mx-auto mb-6" />
              <h3 className="text-2xl font-semibold text-gray-900 mb-2">No addresses yet</h3>
              <p className="text-gray-600 mb-6">Add your first address to get started</p>
              <button
                onClick={handleAddNew}
                className="btn-primary"
              >
                Add Your First Address
              </button>
            </div>
          )}
        </motion.div>

        {/* Add/Edit Address Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {editingAddress ? 'Edit Address' : 'Add New Address'}
                  </h2>
                  <button
                    onClick={handleCloseModal}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address Line 1 *
                    </label>
                    <input
                      {...register('line1', { required: 'Address line 1 is required' })}
                      type="text"
                      className="input-field"
                      placeholder="Street address"
                    />
                    {errors.line1 && (
                      <p className="mt-1 text-sm text-red-600">{errors.line1.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address Line 2
                    </label>
                    <input
                      {...register('line2')}
                      type="text"
                      className="input-field"
                      placeholder="Apartment, suite, etc."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        City *
                      </label>
                      <input
                        {...register('city', { required: 'City is required' })}
                        type="text"
                        className="input-field"
                        placeholder="City"
                      />
                      {errors.city && (
                        <p className="mt-1 text-sm text-red-600">{errors.city.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        State
                      </label>
                      <input
                        {...register('state')}
                        type="text"
                        className="input-field"
                        placeholder="State"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Postal Code
                      </label>
                      <input
                        {...register('postal_code')}
                        type="text"
                        className="input-field"
                        placeholder="ZIP code"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Country *
                      </label>
                      <select
                        {...register('country', { required: 'Country is required' })}
                        className="input-field"
                      >
                        <option value="US">United States</option>
                        <option value="CA">Canada</option>
                        <option value="GB">United Kingdom</option>
                        <option value="AU">Australia</option>
                      </select>
                      {errors.country && (
                        <p className="mt-1 text-sm text-red-600">{errors.country.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center">
                    <input
                      {...register('is_default')}
                      type="checkbox"
                      id="is_default"
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_default" className="ml-2 block text-sm text-gray-700">
                      Set as default address
                    </label>
                  </div>

                  <div className="flex space-x-4 pt-4">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="flex-1 btn-outline"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createMutation.isLoading || updateMutation.isLoading}
                      className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {createMutation.isLoading || updateMutation.isLoading ? (
                        <div className="flex items-center justify-center">
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          {editingAddress ? 'Updating...' : 'Creating...'}
                        </div>
                      ) : (
                        editingAddress ? 'Update Address' : 'Add Address'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}
