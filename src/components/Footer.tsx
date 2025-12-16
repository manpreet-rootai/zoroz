import React from 'react'
import { Link } from 'react-router-dom'
import { ZorozLogo } from './ZorozLogo'
import { Mail, Phone, MapPin, Clock } from 'lucide-react'

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white text-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <ZorozLogo size="xl" />
              <span className="text-xl font-bold"></span>
            </div>
            <p className="text-gray-600 mb-6 max-w-md">
              Premium laundry service that brings convenience to your doorstep. 
              We handle your clothes with care and deliver them fresh and clean.
            </p>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-gray-600">
                <Mail className="w-4 h-4" />
                <span>support@zoroz.com</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <Phone className="w-4 h-4" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <MapPin className="w-4 h-4" />
                <span>123 Laundry St, Clean City, CC 12345</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-600 hover:text-primary-600 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="text-gray-600 hover:text-primary-600 transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/orders/create" className="text-gray-600 hover:text-primary-600 transition-colors">
                  New Order
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-gray-600 hover:text-primary-600 transition-colors">
                  Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Service Info */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Service Hours</h3>
            <div className="space-y-2 text-gray-600">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>Mon - Fri: 8:00 AM - 8:00 PM</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>Saturday: 9:00 AM - 6:00 PM</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>Sunday: 10:00 AM - 4:00 PM</span>
              </div>
            </div>
            
            <div className="mt-6">
              <h4 className="font-semibold mb-2">Pricing</h4>
              <div className="text-sm text-gray-600 space-y-1">
                <div>Delivery: $0.12/km</div>
                <div>Wash & Press: $0.60/item</div>
                <div>Dry Clean: $0.80/item</div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 mt-8 pt-8 text-center text-gray-500">
          <p>&copy; 2024 Zoroz. All rights reserved. Premium laundry service.</p>
        </div>
      </div>
    </footer>
  )
}
