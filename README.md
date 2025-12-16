# Zoroz Frontend - Premium Laundry Service

A stunning, fully functional React TypeScript frontend for the Zoroz laundry service platform. Features a modern, responsive design with complete integration of all backend functionality.

## 🚀 Features

### ✨ **Beautiful UI/UX**
- **Custom Zoroz Logo**: Animated logo component based on the provided design
- **Modern Design**: Clean, professional interface with gradient backgrounds
- **Responsive Layout**: Mobile-first design that works on all devices
- **Smooth Animations**: Framer Motion animations for enhanced user experience
- **Interactive Elements**: Hover effects, loading states, and micro-interactions

### 🔐 **Complete Authentication System**
- **User Registration**: Full registration with email, password, and optional personal info
- **Secure Login**: JWT-based authentication with access and refresh tokens
- **Password Reset**: OTP-based password reset via email
- **Password Change**: Authenticated users can change their passwords
- **Form Validation**: Comprehensive client-side validation with error handling

### 💰 **Pricing Calculator**
- **Real-time Quotes**: Instant price calculation as you type
- **Transparent Pricing**: Clear breakdown of delivery and service costs
- **Interactive Interface**: Easy-to-use form with live updates
- **Pricing Information**: Detailed pricing rules and examples

### 📦 **Order Management**
- **Create Orders**: Full order creation with scheduling options
- **Order Tracking**: Real-time status updates with visual indicators
- **Order History**: Paginated list of all user orders
- **Order Details**: Comprehensive order information and status tracking
- **Order Cancellation**: Cancel orders when appropriate

### 🏠 **Address Management**
- **Multiple Addresses**: Add, edit, and delete multiple addresses
- **Default Address**: Set and manage default delivery address
- **Address Validation**: Proper address formatting and validation
- **Modal Interface**: Clean modal-based address management

### 👤 **User Profile**
- **Profile Management**: Edit personal information
- **Password Security**: Change password with current password verification
- **Account Information**: View account status and statistics
- **Security Tips**: Built-in security recommendations

### 📊 **Dashboard**
- **Quick Actions**: Fast access to common tasks
- **Recent Orders**: Overview of latest orders with status
- **Account Summary**: Key account information at a glance
- **Service Information**: Hours, pricing, and contact details

## 🛠️ **Technology Stack**

- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **React Hook Form** for form management
- **React Query** for data fetching and caching
- **Axios** for API communication
- **React Router** for navigation
- **React Hot Toast** for notifications
- **Lucide React** for icons

## 🚀 **Getting Started**

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Zoroz backend running on `http://127.0.0.1:8000`

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd zoroz-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

### Building for Production

```bash
npm run build
# or
yarn build
```

The built files will be in the `dist` directory.

## 📁 **Project Structure**

```
src/
├── components/          # Reusable UI components
│   ├── ZorozLogo.tsx   # Custom animated logo
│   ├── Navbar.tsx      # Navigation component
│   ├── Footer.tsx      # Footer component
│   └── ProtectedRoute.tsx # Route protection
├── contexts/           # React contexts
│   └── AuthContext.tsx # Authentication context
├── pages/              # Page components
│   ├── HomePage.tsx    # Landing page
│   ├── LoginPage.tsx   # Login page
│   ├── RegisterPage.tsx # Registration page
│   ├── DashboardPage.tsx # User dashboard
│   ├── PricingPage.tsx # Pricing calculator
│   ├── OrdersPage.tsx  # Orders list
│   ├── OrderCreatePage.tsx # Create order
│   ├── OrderDetailPage.tsx # Order details
│   ├── AddressesPage.tsx # Address management
│   └── ProfilePage.tsx # User profile
├── services/           # API services
│   └── api.ts         # API client and endpoints
├── App.tsx            # Main app component
├── main.tsx          # App entry point
└── index.css         # Global styles
```

## 🎨 **Design Features**

### **Color Scheme**
- **Primary Blue**: Professional, trustworthy
- **Secondary Blue**: Complementary accents
- **Gradients**: Beautiful gradient backgrounds
- **Status Colors**: Clear visual status indicators

### **Typography**
- **Inter Font**: Clean, modern typography
- **Hierarchy**: Clear heading and text hierarchy
- **Responsive**: Scales appropriately on all devices

### **Components**
- **Cards**: Consistent card-based layout
- **Buttons**: Multiple button styles with hover effects
- **Forms**: Clean, accessible form inputs
- **Modals**: Smooth modal interactions
- **Loading States**: Elegant loading indicators

## 🔌 **API Integration**

The frontend integrates with all backend endpoints:

- **Authentication**: `/auth/*` - Login, register, password reset
- **Users**: `/users/*` - User profile management
- **Pricing**: `/pricing/*` - Price calculations
- **Orders**: `/orders/*` - Order CRUD operations
- **Addresses**: `/addresses/*` - Address management

### **Error Handling**
- Comprehensive error handling for all API calls
- User-friendly error messages
- Automatic token refresh on 401 errors
- Loading states for all async operations

## 📱 **Responsive Design**

- **Mobile First**: Designed for mobile devices first
- **Breakpoints**: 
  - Mobile: < 768px
  - Tablet: 768px - 1024px
  - Desktop: > 1024px
- **Touch Friendly**: Large touch targets and gestures
- **Performance**: Optimized for mobile performance

## 🎯 **Key Features in Detail**

### **Zoroz Logo Component**
- Animated SVG logo based on the provided design
- Washing machine, t-shirt, question mark hanger
- Floating bubbles and sparkle effects
- Multiple sizes and customizable styling

### **Real-time Pricing**
- Live price calculation as you type
- Automatic quote updates
- Clear cost breakdown
- Example calculations

### **Order Status Tracking**
- Visual status indicators
- Status descriptions
- Progress tracking
- Order cancellation when appropriate

### **Address Management**
- Modal-based interface
- Default address handling
- Form validation
- CRUD operations

## 🚀 **Performance Optimizations**

- **Code Splitting**: Lazy loading of components
- **Image Optimization**: Optimized images and icons
- **Bundle Size**: Minimal bundle size with tree shaking
- **Caching**: React Query for intelligent caching
- **Animations**: Hardware-accelerated animations

## 🔒 **Security Features**

- **JWT Tokens**: Secure authentication
- **Token Refresh**: Automatic token renewal
- **Input Validation**: Client and server-side validation
- **XSS Protection**: Sanitized inputs
- **CSRF Protection**: Secure API calls

## 📈 **Future Enhancements**

- **Real-time Notifications**: WebSocket integration
- **Push Notifications**: Browser notifications
- **Offline Support**: Service worker implementation
- **Advanced Filtering**: Enhanced order filtering
- **Analytics**: User behavior tracking
- **Multi-language**: Internationalization support

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 **License**

This project is licensed under the MIT License.

## 🎉 **Conclusion**

The Zoroz frontend is a complete, production-ready application that provides an exceptional user experience for the laundry service platform. With its modern design, comprehensive functionality, and robust architecture, it's ready to serve customers and scale with the business.

**Key Highlights:**
- ✅ Complete feature parity with backend
- ✅ Beautiful, responsive design
- ✅ Excellent user experience
- ✅ Production-ready code
- ✅ Comprehensive error handling
- ✅ Mobile-optimized
- ✅ Accessible and inclusive

---

**Built with ❤️ for Zoroz - Premium Laundry Service**