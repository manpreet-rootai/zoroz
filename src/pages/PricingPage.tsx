import React, { useState, useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { pricingAPI, locationAPI } from '../services/api'
import { motion } from 'framer-motion'
import { DistanceMap } from '../components/DistanceMap'
import { Calculator, Truck, Sparkles, Shield, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'

interface PricingForm {
  distance_km: number
  count_wash_press: number
  count_dry_clean: number
}

interface QuoteResponse {
  delivery_cost_dollars: number
  wash_press_cost_dollars: number
  dry_clean_cost_dollars: number
  total_cost_dollars: number
}

export const PricingPage: React.FC = () => {
  const [quote, setQuote] = useState<QuoteResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [lastCalculation, setLastCalculation] = useState<PricingForm | null>(null)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    setValue,
  } = useForm<PricingForm>({
    defaultValues: {
      distance_km: 0,
      count_wash_press: 0,
      count_dry_clean: 0,
    }
  })

  const [distanceVal, washVal, dryVal] = useWatch({
    control,
    name: ['distance_km', 'count_wash_press', 'count_dry_clean'] as const,
  })

  const calculateQuote = async (data: PricingForm, showToast: boolean = false) => {
    setIsLoading(true)
    try {
      const response = await pricingAPI.getQuote(data)
      setQuote(response.data)
      setLastCalculation(data)
      if (showToast) {
        toast.success('Price calculated successfully!')
      }
    } catch (error: any) {
      toast.error('Failed to calculate price. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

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
      const { data } = await locationAPI.radarDistance(user_lat, user_lng)
      const raw = Number(data.distance_km)
      const distance_km = Math.round((isNaN(raw) ? 0 : raw) * 10) / 10
      setValue('distance_km', distance_km, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
      toast.success(`Distance set to ${distance_km.toFixed(1)} km`)
    } catch (e: any) {
      if (e?.code === 1) {
        // PERMISSION_DENIED
        toast.error('Location permission denied')
      } else {
        toast.error('Failed to get distance from Radar')
      }
    } finally {
      setIsLocating(false)
    }
  }

  const onSubmit = (data: PricingForm) => {
    calculateQuote(data, true)
  }

  // Auto-calculate when values change (with debounce, and only on real changes)
  useEffect(() => {
    const timer = setTimeout(() => {
      const data: PricingForm = {
        distance_km: Number(distanceVal) || 0,
        count_wash_press: Number(washVal) || 0,
        count_dry_clean: Number(dryVal) || 0,
      }
      if (data.distance_km > 0 || data.count_wash_press > 0 || data.count_dry_clean > 0) {
        const changed =
          !lastCalculation ||
          data.distance_km !== lastCalculation.distance_km ||
          data.count_wash_press !== lastCalculation.count_wash_press ||
          data.count_dry_clean !== lastCalculation.count_dry_clean
        if (changed) {
          calculateQuote(data, false)
        }
      }
    }, 700)
    return () => clearTimeout(timer)
  }, [distanceVal, washVal, dryVal, lastCalculation])

  const pricingInfo = [
    {
      icon: <Truck className="w-8 h-8" />,
      service: "Delivery",
      rate: "$0.12",
      unit: "per kilometer",
      description: "Door-to-door pickup and delivery service"
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      service: "Wash & Press",
      rate: "$0.60",
      unit: "per item",
      description: "Professional washing and pressing service"
    },
    {
      icon: <Shield className="w-8 h-8" />,
      service: "Dry Clean",
      rate: "$0.80",
      unit: "per item",
      description: "Specialized dry cleaning for delicate items"
    }
  ]

  // Inline live map that queries browser location when rendering
  const LiveMap: React.FC = () => {
    const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
    useEffect(() => {
      navigator.geolocation.getCurrentPosition(
        (p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => setCoords(null),
        { enableHighAccuracy: true }
      )
    }, [])
    if (!coords) return <div className="text-sm text-gray-500">Allow location to preview the route.</div>
    return (
      <DistanceMap officeLat={30.705731} officeLng={76.684802} userLat={coords.lat} userLng={coords.lng} />
    )
  }

  return (
    <div className="min-h-screen gradient-bg py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Pricing Calculator
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get an instant quote for your laundry service. Our transparent pricing ensures you know exactly what you'll pay.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Calculator Form (Wizard) */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="card"
          >
            <div className="flex items-center mb-6">
              <Calculator className="w-6 h-6 text-primary-600 mr-2" />
              <h2 className="text-2xl font-semibold text-gray-900">Calculate Your Price</h2>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Step indicator */}
              <div className="text-sm text-gray-600">Step {step} of 3</div>

              {/* Step 1: Wash & Press */}
              {step === 1 && (
                <div>
                  <label htmlFor="count_wash_press" className="block text-sm font-medium text-gray-700 mb-2">
                    Wash & Press Items
                  </label>
                  <input
                    {...register('count_wash_press', {
                      required: 'Number of items is required',
                      min: { value: 0, message: 'Must be 0 or greater' }
                    })}
                    type="number"
                    min="0"
                    className="input-field"
                    placeholder="Number of wash & press items"
                  />
                  {errors.count_wash_press && (
                    <p className="mt-1 text-sm text-red-600">{errors.count_wash_press.message}</p>
                  )}
                  <div className="flex justify-end mt-4">
                    <button type="button" onClick={() => setStep(2)} className="btn-primary">Next</button>
                  </div>
                </div>
              )}

              {/* Step 2: Dry Clean */}
              {step === 2 && (
                <div>
                  <label htmlFor="count_dry_clean" className="block text-sm font-medium text-gray-700 mb-2">
                    Dry Clean Items
                  </label>
                  <input
                    {...register('count_dry_clean', {
                      required: 'Number of items is required',
                      min: { value: 0, message: 'Must be 0 or greater' }
                    })}
                    type="number"
                    min="0"
                    className="input-field"
                    placeholder="Number of dry clean items"
                  />
                  {errors.count_dry_clean && (
                    <p className="mt-1 text-sm text-red-600">{errors.count_dry_clean.message}</p>
                  )}
                  <div className="flex justify-between mt-4">
                    <button type="button" onClick={() => setStep(1)} className="btn-outline">Back</button>
                    <button type="button" onClick={() => setStep(3)} className="btn-primary">Next</button>
                  </div>
                </div>
              )}

              {/* Step 3: Location & Distance */}
              {step === 3 && (
                <div>
                  <label htmlFor="distance_km" className="block text-sm font-medium text-gray-700 mb-2">
                    Distance (kilometers)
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
                      placeholder="Enter distance in km"
                    />
                    <button
                      type="button"
                      onClick={fillDistanceFromRadar}
                      disabled={isLocating}
                      className="px-3 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50"
                      title="Use my current location"
                    >
                      {isLocating ? 'Locating…' : 'Use my location'}
                    </button>
                  </div>
                  {errors.distance_km && (
                    <p className="mt-1 text-sm text-red-600">{errors.distance_km.message}</p>
                  )}

                  <div className="flex justify-between mt-6">
                    <button type="button" onClick={() => setStep(2)} className="btn-outline">Back</button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <div className="flex items-center justify-center">
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Calculating...
                        </div>
                      ) : (
                        'Calculate Price'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </motion.div>

          {/* Quote Results */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="space-y-6"
          >
            {/* Quote Display */}
            {quote && (
              <div className="card bg-gradient-to-br from-primary-50 to-secondary-50 border-2 border-primary-200">
                <h3 className="text-2xl font-semibold text-gray-900 mb-4">Your Quote</h3>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">Delivery ({lastCalculation?.distance_km} km)</span>
                    <span className="font-semibold">${quote.delivery_cost_dollars.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">Wash & Press ({lastCalculation?.count_wash_press} items)</span>
                    <span className="font-semibold">${quote.wash_press_cost_dollars.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">Dry Clean ({lastCalculation?.count_dry_clean} items)</span>
                    <span className="font-semibold">${quote.dry_clean_cost_dollars.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-3 bg-primary-100 rounded-lg px-4">
                    <span className="text-lg font-semibold text-gray-900">Total Cost</span>
                    <span className="text-2xl font-bold text-primary-600">${quote.total_cost_dollars.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Map preview when we have a distance and user location */}
            {lastCalculation?.distance_km && lastCalculation.distance_km > 0 && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Route preview</h3>
                {/* Use office coords used on server: 30.705731, 76.684802 */}
                {/* We approximate user position by asking the browser again for display purposes */}
                {/* This avoids storing coords in form. */}
                <LiveMap />
              </div>
            )}

            {/* Pricing Information */}
            <div className="card">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Pricing Information</h3>
              <div className="space-y-4">
                {pricingInfo.map((item, index) => (
                  <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                    <div className="text-primary-600 flex-shrink-0">
                      {item.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-semibold text-gray-900">{item.service}</h4>
                        <span className="text-lg font-bold text-primary-600">
                          {item.rate} <span className="text-sm font-normal text-gray-500">{item.unit}</span>
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Example Calculation */}
            <div className="card bg-yellow-50 border-yellow-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Example Calculation</h3>
              <div className="text-sm text-gray-700 space-y-1">
                <p><strong>20 wash items from 16 km away:</strong></p>
                <p>• Delivery: 16 km × $0.12 = $1.92</p>
                <p>• Wash & Press: 20 items × $0.60 = $12.00</p>
                <p>• <strong>Total: $13.92</strong></p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
