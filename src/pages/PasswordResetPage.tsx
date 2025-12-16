import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { authAPI } from '../services/api'
import { ZorozLogo } from '../components/ZorozLogo'
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

interface ResetRequestForm {
  email: string
}

interface ResetVerifyForm {
  otp_code: string
}

interface ResetCompleteForm {
  new_password: string
  confirm_password: string
}

type ResetStep = 'request' | 'verify' | 'complete'

export const PasswordResetPage: React.FC = () => {
  const [step, setStep] = useState<ResetStep>('request')
  const [email, setEmail] = useState('')
  const [verifiedOtp, setVerifiedOtp] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const requestForm = useForm<ResetRequestForm>()
  const verifyForm = useForm<ResetVerifyForm>()
  const completeForm = useForm<ResetCompleteForm>()

  const handleRequestReset = async (data: ResetRequestForm) => {
    setIsLoading(true)
    try {
      console.log('Requesting password reset (v2) for:', data.email)
      const response = await authAPI.requestPasswordResetV2(data.email)
      console.log('Password reset response:', response)
      setEmail(data.email)
      setStep('verify')
      toast.success('OTP sent to your email')
    } catch (error: any) {
      console.error('Password reset request error:', error)
      console.error('Error response:', error.response?.data)
      toast.error('Failed to send reset email. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyOTP = async (data: ResetVerifyForm) => {
    setIsLoading(true)
    try {
      console.log('Verifying OTP:', { 
        email, 
        otp: data.otp_code,
        otpLength: data.otp_code.length,
        otpType: typeof data.otp_code,
        otpTrimmed: data.otp_code.trim(),
        otpTrimmedLength: data.otp_code.trim().length
      })
      
      // Log the exact request being sent
      const requestData = { email, otp_code: data.otp_code }
      console.log('Sending request data:', requestData)
      console.log('Request data JSON:', JSON.stringify(requestData))
      
      const response = await authAPI.verifyOTPV2(email, data.otp_code)
      console.log('OTP verification response:', response)
      setVerifiedOtp(data.otp_code)
      setStep('complete')
      toast.success('OTP verified successfully')
    } catch (error: any) {
      console.error('OTP verification error:', error)
      console.error('Error response:', error.response?.data)
      console.error('Error status:', error.response?.status)
      console.error('Error headers:', error.response?.headers)
      console.error('Full error:', error)
      toast.error('Invalid or expired OTP. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCompleteReset = async (data: ResetCompleteForm) => {
    if (data.new_password !== data.confirm_password) {
      toast.error('Passwords do not match')
      return
    }

    setIsLoading(true)
    try {
      if (!email || !verifiedOtp) {
        toast.error('Missing email or verified OTP. Please verify OTP again.')
        setStep('verify')
        return
      }
      await authAPI.resetPasswordV2(email, verifiedOtp, data.new_password)
      toast.success('Password reset successfully! You can now log in.')
      setStep('request')
      setEmail('')
      setVerifiedOtp('')
      requestForm.reset()
      verifyForm.reset()
      completeForm.reset()
    } catch (error: any) {
      toast.error('Failed to reset password. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const goBack = () => {
    if (step === 'verify') {
      setStep('request')
    } else if (step === 'complete') {
      setStep('verify')
    }
  }

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <ZorozLogo size="lg" className="mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Reset Password
          </h2>
          <p className="text-gray-600">
            {step === 'request' && 'Enter your email to receive a reset code'}
            {step === 'verify' && 'Enter the OTP code sent to your email'}
            {step === 'complete' && 'Create your new password'}
          </p>
        </div>

        <div className="card">
          {/* Step 1: Request Reset */}
          {step === 'request' && (
            <form onSubmit={requestForm.handleSubmit(handleRequestReset)} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    {...requestForm.register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address'
                      }
                    })}
                    type="email"
                    className="input-field pl-10"
                    placeholder="Enter your email"
                  />
                </div>
                {requestForm.formState.errors.email && (
                  <p className="mt-1 text-sm text-red-600">
                    {requestForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Sending...' : 'Send Reset Code'}
              </button>
            </form>
          )}

          {/* Step 2: Verify OTP */}
          {step === 'verify' && (
            <form onSubmit={verifyForm.handleSubmit(handleVerifyOTP)} className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-blue-600 mr-2" />
                  <span className="text-sm text-blue-800">
                    OTP sent to {email}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="otp_code" className="block text-sm font-medium text-gray-700 mb-2">
                  OTP Code
                </label>
                  <input
                    {...verifyForm.register('otp_code', {
                      required: 'OTP code is required',
                      minLength: { value: 6, message: 'OTP code must be 6 digits' },
                      maxLength: { value: 6, message: 'OTP code must be 6 digits' },
                      pattern: {
                        value: /^\d{6}$/,
                        message: 'OTP code must be exactly 6 digits'
                      }
                    })}
                    type="text"
                    className="input-field text-center text-lg tracking-widest"
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    inputMode="numeric"
                    onChange={(e) => {
                      console.log('OTP input changed:', e.target.value, 'Length:', e.target.value.length)
                      verifyForm.setValue('otp_code', e.target.value)
                    }}
                  />
                {verifyForm.formState.errors.otp_code && (
                  <p className="mt-1 text-sm text-red-600">
                    {verifyForm.formState.errors.otp_code.message}
                  </p>
                )}
              </div>

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex-1 btn-outline"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Verifying...' : 'Verify Code'}
                </button>
              </div>
              
              {/* Debug: Get latest OTP */}
              <button
                type="button"
                onClick={async () => {
                  try {
                    const response = await fetch(`/api/auth/debug/latest-otp/${email}`)
                    const data = await response.json()
                    console.log('Latest OTP for debugging:', data)
                    if (data.otp_code) {
                      toast.success(`Latest OTP: ${data.otp_code}`)
                      // Auto-fill the OTP field
                      verifyForm.setValue('otp_code', data.otp_code)
                    } else {
                      toast.error('No valid OTP found')
                    }
                  } catch (error) {
                    console.error('Error getting latest OTP:', error)
                    toast.error('Failed to get latest OTP')
                  }
                }}
                className="w-full mt-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
              >
                Get Latest OTP (Debug)
              </button>
              
            </form>
          )}

          {/* Step 3: Complete Reset */}
          {step === 'complete' && (
            <form onSubmit={completeForm.handleSubmit(handleCompleteReset)} className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                  <span className="text-sm text-green-800">
                    OTP verified successfully
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="new_password" className="block text-sm font-medium text-gray-700 mb-2">
                  New Password
                </label>
                <input
                  {...completeForm.register('new_password', {
                    required: 'Password is required',
                    minLength: { value: 6, message: 'Password must be at least 6 characters' }
                  })}
                  type="password"
                  className="input-field"
                  placeholder="Enter new password"
                />
                {completeForm.formState.errors.new_password && (
                  <p className="mt-1 text-sm text-red-600">
                    {completeForm.formState.errors.new_password.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="confirm_password" className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm New Password
                </label>
                <input
                  {...completeForm.register('confirm_password', {
                    required: 'Please confirm your password'
                  })}
                  type="password"
                  className="input-field"
                  placeholder="Confirm new password"
                />
                {completeForm.formState.errors.confirm_password && (
                  <p className="mt-1 text-sm text-red-600">
                    {completeForm.formState.errors.confirm_password.message}
                  </p>
                )}
              </div>

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex-1 btn-outline"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="text-sm text-primary-600 hover:text-primary-500"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
