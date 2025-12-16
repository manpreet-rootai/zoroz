import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useQuery } from 'react-query'
import { ordersAPI, pricingAPI, addressesAPI, locationAPI } from '../services/api'
import { motion } from 'framer-motion'
import { 
  Calculator, 
  MapPin, 
  Package, 
  Calendar,
  Clock,
  CheckCircle,
  ArrowRight,
  RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'
import { DistanceMap } from '../components/DistanceMap'

interface OrderForm {
  distance_km: number
  count_wash_press: number
  count_dry_clean: number
  scheduled_pickup_at?: string
  scheduled_delivery_at?: string
}

interface QuoteResponse {
  delivery_cost_dollars: number
  wash_press_cost_dollars: number
  dry_clean_cost_dollars: number
  total_cost_dollars: number
}

export const OrderCreatePage: React.FC = () => {
  const navigate = useNavigate()
  const [isCalculating, setIsCalculating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [quote, setQuote] = useState<QuoteResponse | null>(null)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [isLocating, setIsLocating] = useState(false)
  const [suggestedAddress, setSuggestedAddress] = useState<{ line1?: string; line2?: string; city?: string; state?: string; postal_code?: string; country?: string } | null>(null)

  // Map/geolocation state
  const [userLat, setUserLat] = useState<number | null>(null)
  const [userLng, setUserLng] = useState<number | null>(null)
  // Match backend OFFICE_LAT/LNG from app/routers/location.py
  const officeLat = 30.705731
  const officeLng = 76.684802

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue
  } = useForm<OrderForm>({
    defaultValues: {
      distance_km: 0,
      count_wash_press: 0,
      count_dry_clean: 0,
    }
  })

  const watchedValues = watch()
  const computedDistance = Number(watchedValues.distance_km || 0)

  // Fetch user addresses
  const { data: addresses } = useQuery(
    'user-addresses',
    () => addressesAPI.getAll(),
    {
      select: (response) => response.data,
      onError: () => {
        toast.error('Failed to load addresses')
      }
    }
  )

  const calculateQuote = async (data: OrderForm) => {
    if (data.distance_km <= 0 && data.count_wash_press <= 0 && data.count_dry_clean <= 0) {
      setQuote(null)
      return
    }

    setIsCalculating(true)
    try {
      const response = await pricingAPI.getQuote({
        distance_km: data.distance_km || 0,
        count_wash_press: data.count_wash_press || 0,
        count_dry_clean: data.count_dry_clean || 0,
      })
      setQuote(response.data)
    } catch (error: any) {
      toast.error('Failed to calculate price')
    } finally {
      setIsCalculating(false)
    }
  }

  const onSubmit = async (data: OrderForm) => {
    if (!quote) {
      toast.error('Please calculate the price first')
      return
    }
    // Require address fields
    const addr = suggestedAddress || defaultAddress
    if (!addr || !addr.line1 || !addr.city || !addr.country) {
      toast.error('Please provide your pickup address (line1, city, country)')
      setStep(3)
      return
    }

    setIsSubmitting(true)
    try {
      const orderData = {
        ...data,
        scheduled_pickup_at: data.scheduled_pickup_at || undefined,
        scheduled_delivery_at: data.scheduled_delivery_at || undefined,
      }

      const response = await ordersAPI.create(orderData)
      toast.success('Order created successfully!')
      navigate(`/orders/${response.data.id}`)
    } catch (error: any) {
      toast.error('Failed to create order. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Auto-calculate when values change
  React.useEffect(() => {
    const timer = setTimeout(() => {
      calculateQuote(watchedValues)
    }, 1000)

    return () => clearTimeout(timer)
  }, [watchedValues])

  const getCurrentPosition = () =>
    new Promise<GeolocationPosition>((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true })
    )

  const fillDistanceFromRadar = async () => {
    setIsLocating(true)
    try {
      const pos = await getCurrentPosition()
      const user_lat = pos.coords.latitude
      const user_lng = pos.coords.longitude
      setUserLat(user_lat)
      setUserLng(user_lng)
      const { data } = await locationAPI.radarDistance(user_lat, user_lng)
      const distance_km = Math.round((Number(data.distance_km) || 0) * 10) / 10
      setValue('distance_km', distance_km, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
      toast.success(`Distance set to ${distance_km.toFixed(1)} km`)
      // Also try reverse geocoding to suggest address
      const rev = await locationAPI.reverseAddress(user_lat, user_lng)
      if (rev.data?.address) setSuggestedAddress(rev.data.address)
      // Advance after filling distance
      setStep(3)
    } catch (e: any) {
      if (e?.code === 1) toast.error('Location permission denied')
      else toast.error('Failed to get distance from Radar')
    } finally {
      setIsLocating(false)
    }
  }

  // Prompt for location proactively so Chrome permission appears when landing
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLat(pos.coords.latitude)
          setUserLng(pos.coords.longitude)
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000 }
      )
    }
  }, [])

  const defaultAddress = addresses?.find(addr => addr.is_default)
  const addressForSubmit = (suggestedAddress || defaultAddress) as any
  const isAddressComplete = Boolean(addressForSubmit && addressForSubmit.line1 && addressForSubmit.city && addressForSubmit.country)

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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Order</h1>
          <p className="text-gray-600">Fill in the details to create your laundry order</p>
        </motion.div>

        {/* Map above the form */}
        {userLat !== null && userLng !== null && (
          <div className="mb-4">
            <DistanceMap userLat={userLat} userLng={userLng} officeLat={officeLat} officeLng={officeLng} />
          </div>
        )}
        {computedDistance > 0 && (
          <div className="mb-8 text-sm text-gray-700">
            Distance from company: <span className="font-semibold">{computedDistance.toFixed(1)} km</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Form */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="lg:col-span-2"
          >
            <div className="card">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Step indicator */}
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">Step {step} of 3</div>
                </div>

                {/* Step 1: Wash & Press */}
                {step === 1 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Package className="w-5 h-5 mr-2 text-primary-600" />
                      Wash & Press Items
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="count_wash_press" className="block text-sm font-medium text-gray-700 mb-2">
                          Wash & Press Items *
                        </label>
                        <input
                          {...register('count_wash_press', {
                            required: 'Number of items is required',
                            min: { value: 0, message: 'Must be 0 or greater' }
                          })}
                          type="number"
                          min="0"
                          className="input-field"
                          placeholder="0"
                        />
                        {errors.count_wash_press && (
                          <p className="mt-1 text-sm text-red-600">{errors.count_wash_press.message}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-end mt-4">
                      <button type="button" onClick={() => setStep(2)} className="btn-primary">Next</button>
                    </div>
                  </div>
                )}

                {/* Step 2: Dry Clean */}
                {step === 2 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Package className="w-5 h-5 mr-2 text-primary-600" />
                      Dry Clean Items
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="count_dry_clean" className="block text-sm font-medium text-gray-700 mb-2">
                          Dry Clean Items *
                        </label>
                        <input
                          {...register('count_dry_clean', {
                            required: 'Number of items is required',
                            min: { value: 0, message: 'Must be 0 or greater' }
                          })}
                          type="number"
                          min="0"
                          className="input-field"
                          placeholder="0"
                        />
                        {errors.count_dry_clean && (
                          <p className="mt-1 text-sm text-red-600">{errors.count_dry_clean.message}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between mt-4">
                      <button type="button" onClick={() => setStep(1)} className="btn-outline">Back</button>
                      <button type="button" onClick={() => setStep(3)} className="btn-primary">Next</button>
                    </div>
                  </div>
                )}

                {/* Step 3: Location + Distance */}
                {step === 3 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <MapPin className="w-5 h-5 mr-2 text-primary-600" />
                      Location & Distance
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="distance_km" className="block text-sm font-medium text-gray-700 mb-2">
                          Distance (km) *
                        </label>
                        <div className="flex gap-3">
                          <input
                            {...register('distance_km', {
                              required: 'Distance is required',
                              min: { value: 0, message: 'Distance must be 0 or greater' }
                            })}
                            type="number"
                            step="0.1"
                            min="0"
                            className="input-field flex-1"
                            placeholder="0.0"
                          />
                          <button
                            type="button"
                            onClick={fillDistanceFromRadar}
                            disabled={isLocating}
                            className="px-3 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50"
                          >
                            {isLocating ? 'Locating…' : 'Use my location'}
                          </button>
                        </div>
                        {computedDistance > 0 && (
                          <p className="mt-2 text-sm text-gray-700">Distance from company: <span className="font-semibold">{computedDistance.toFixed(1)} km</span></p>
                        )}
                        {errors.distance_km && (
                          <p className="mt-1 text-sm text-red-600">{errors.distance_km.message}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between mt-4">
                      <button type="button" onClick={() => setStep(2)} className="btn-outline">Back</button>
                      <button type="button" onClick={() => calculateQuote(watchedValues)} className="btn-primary">Get Price</button>
                    </div>
                  </div>
                )}

                {/* Scheduling */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Calendar className="w-5 h-5 mr-2 text-primary-600" />
                    Scheduling (Optional)
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="scheduled_pickup_at" className="block text-sm font-medium text-gray-700 mb-2">
                        Scheduled Pickup
                      </label>
                      <input
                        {...register('scheduled_pickup_at')}
                        type="datetime-local"
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label htmlFor="scheduled_delivery_at" className="block text-sm font-medium text-gray-700 mb-2">
                        Scheduled Delivery
                      </label>
                      <input
                        {...register('scheduled_delivery_at')}
                        type="datetime-local"
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>

                {/* Address Info */}
                <div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <MapPin className="w-5 h-5 mr-2 text-primary-600" />
                      Pickup Address
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        value={(suggestedAddress?.line1) ?? (defaultAddress?.line1 ?? '')}
                        onChange={(e) => setSuggestedAddress({ ...(suggestedAddress || {}), line1: e.target.value })}
                        className="input-field"
                        placeholder="Address line 1"
                      />
                      <input
                        value={(suggestedAddress?.line2) ?? (defaultAddress?.line2 ?? '')}
                        onChange={(e) => setSuggestedAddress({ ...(suggestedAddress || {}), line2: e.target.value })}
                        className="input-field"
                        placeholder="Address line 2 (optional)"
                      />
                      <input
                        value={(suggestedAddress?.city) ?? (defaultAddress?.city ?? '')}
                        onChange={(e) => setSuggestedAddress({ ...(suggestedAddress || {}), city: e.target.value })}
                        className="input-field"
                        placeholder="City"
                      />
                      <input
                        value={(suggestedAddress?.state) ?? (defaultAddress?.state ?? '')}
                        onChange={(e) => setSuggestedAddress({ ...(suggestedAddress || {}), state: e.target.value })}
                        className="input-field"
                        placeholder="State"
                      />
                      <input
                        value={(suggestedAddress?.postal_code) ?? (defaultAddress?.postal_code ?? '')}
                        onChange={(e) => setSuggestedAddress({ ...(suggestedAddress || {}), postal_code: e.target.value })}
                        className="input-field"
                        placeholder="Postal code"
                      />
                      <input
                        value={(suggestedAddress?.country) ?? (defaultAddress?.country ?? '')}
                        onChange={(e) => setSuggestedAddress({ ...(suggestedAddress || {}), country: e.target.value })}
                        className="input-field"
                        placeholder="Country"
                      />
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                      You can edit the detected address before placing the order.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end space-x-4">
                  <button
                    type="button"
                    onClick={() => navigate('/orders')}
                    className="btn-outline"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !quote || !isAddressComplete}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <div className="flex items-center">
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Creating Order...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        Create Order
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </div>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>

          {/* Price Calculator */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-6"
          >
            {/* Quote Display */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Calculator className="w-5 h-5 mr-2 text-primary-600" />
                  Price Quote
                </h3>
                {isCalculating && (
                  <RefreshCw className="w-4 h-4 text-primary-600 animate-spin" />
                )}
              </div>

              {quote ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">Delivery ({watchedValues.distance_km} km)</span>
                    <span className="font-semibold">${quote.delivery_cost_dollars.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">Wash & Press ({watchedValues.count_wash_press} items)</span>
                    <span className="font-semibold">${quote.wash_press_cost_dollars.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">Dry Clean ({watchedValues.count_dry_clean} items)</span>
                    <span className="font-semibold">${quote.dry_clean_cost_dollars.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-3 bg-primary-100 rounded-lg px-4">
                    <span className="text-lg font-semibold text-gray-900">Total Cost</span>
                    <span className="text-2xl font-bold text-primary-600">${quote.total_cost_dollars.toFixed(2)}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calculator className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">Enter service details to see pricing</p>
                </div>
              )}
            </div>

            {/* Pricing Info */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pricing Information</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Delivery</span>
                  <span className="font-semibold">$0.12/km</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Wash & Press</span>
                  <span className="font-semibold">$0.60/item</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Dry Clean</span>
                  <span className="font-semibold">$0.80/item</span>
                </div>
              </div>
            </div>

            {/* Service Hours */}
            <div className="card bg-gradient-to-br from-primary-50 to secondary-50">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Clock className="w-5 h-5 mr-2 text-primary-600" />
                Service Hours
              </h3>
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
          </motion.div>
        </div>
      </div>
    </div>
  )
}
