# Zoroz Admin Portal

A comprehensive admin portal for managing the Zoroz laundry service platform.

## Features

### 🔐 Admin Authentication
- Secure admin login with JWT tokens
- Role-based access control (Admin/Super Admin)
- Token refresh mechanism
- Session management

### 📦 Order Management
- View all customer orders with filtering and search
- Accept orders (change status from "on_the_way_to_pickup" to "picked_up")
- Update order status throughout the process:
  - On the Way to Pickup → Picked Up
  - Picked Up → Washing
  - Washing → Packing
  - Packing → Delivered
- View detailed order information
- Track order timeline and events
- Order statistics and analytics

### 👥 User Management
- View all registered users
- Search users by email, name, or mobile
- Filter users by admin status and active status
- Toggle admin privileges for users
- Activate/deactivate user accounts
- View detailed user profiles
- User statistics and analytics

### 📊 Dashboard
- Overview of key metrics
- Recent orders summary
- Order status breakdown
- User statistics
- Quick action buttons

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - ORM for database operations
- **PostgreSQL** - Database
- **JWT** - Authentication tokens
- **Pydantic** - Data validation

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **React Router** - Navigation
- **React Query** - Data fetching and caching
- **Framer Motion** - Animations
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

## Project Structure

```
admin/
└── frontend/
    ├── src/
    │   ├── components/       # Reusable UI components
    │   ├── contexts/         # React contexts (Auth)
    │   ├── pages/           # Admin pages
    │   ├── services/        # API service functions
    │   └── App.tsx          # Main app component
    ├── package.json
    └── vite.config.ts

# Admin backend routes are now in app/admin_routers/
```

## Setup Instructions

### Backend Setup

1. **Install Dependencies**
   ```bash
   cd app
   pip install -r requirements.txt
   ```

2. **Database Setup**
   - Ensure PostgreSQL is running
   - Create database: `zoroz`
   - Update connection string in `app/core/config.py`

3. **Run Main API (includes Admin routes)**
   ```bash
   cd app
   uvicorn main:app --reload --port 8000
   ```

### Frontend Setup

1. **Install Dependencies**
   ```bash
   cd admin/frontend
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm run dev
   ```
   - Admin portal will be available at `http://localhost:3001`

## API Endpoints

### Admin Authentication
- `POST /admin/auth/login` - Admin login
- `POST /admin/auth/refresh` - Refresh tokens
- `GET /admin/auth/me` - Get admin profile

### Order Management
- `GET /admin/orders/` - Get all orders (with filtering)
- `GET /admin/orders/{id}` - Get order details
- `PATCH /admin/orders/{id}/status` - Update order status
- `POST /admin/orders/{id}/accept` - Accept order
- `GET /admin/orders/{id}/events` - Get order events
- `GET /admin/orders/stats/summary` - Get order statistics

### User Management
- `GET /admin/users/` - Get all users (with filtering)
- `GET /admin/users/{id}` - Get user details
- `PATCH /admin/users/{id}/toggle-admin` - Toggle admin status
- `PATCH /admin/users/{id}/toggle-active` - Toggle active status
- `GET /admin/users/stats/summary` - Get user statistics

## Admin Workflow

### Order Processing
1. **Customer creates order** → Status: "on_the_way_to_pickup"
2. **Admin accepts order** → Status: "picked_up"
3. **Admin starts washing** → Status: "washing"
4. **Admin starts packing** → Status: "packing"
5. **Admin marks delivered** → Status: "delivered"

### User Management
- **Regular Users**: Can create orders, manage addresses
- **Admin Users**: Can manage orders and users
- **Super Admin**: Full system access

## Security Features

- JWT-based authentication
- Role-based access control
- Admin-only endpoints protection
- Input validation and sanitization
- CORS configuration
- Token refresh mechanism

## Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL=postgresql+psycopg2://postgres:password@localhost:5432/zoroz

# JWT
JWT_SECRET_KEY=your-secret-key
JWT_ALGORITHM=HS256

# Super Admin (for initial setup)
SUPERADMIN_EMAIL=admin@zoroz.com
SUPERADMIN_PASSWORD=admin123
```

## Usage

1. **Access Admin Portal**: Navigate to `http://localhost:3001`
2. **Login**: Use admin credentials (set via environment variables)
3. **Manage Orders**: View, accept, and update order statuses
4. **Manage Users**: View user accounts and manage permissions
5. **Monitor Dashboard**: Track key metrics and recent activity

## Features in Detail

### Order Management
- **Real-time Updates**: Order status changes are reflected immediately
- **Email Notifications**: Customers receive email updates on status changes
- **Order Timeline**: Complete history of order status changes
- **Search & Filter**: Find orders by ID, customer email, or status
- **Bulk Actions**: Quick status updates for multiple orders

### User Management
- **User Search**: Find users by email, name, or mobile number
- **Role Management**: Grant/revoke admin privileges
- **Account Control**: Activate/deactivate user accounts
- **User Analytics**: View user statistics and order history

### Dashboard Analytics
- **Order Metrics**: Total orders, recent orders, revenue
- **User Metrics**: Total users, active users, admin users
- **Status Breakdown**: Orders by status
- **Quick Actions**: Direct links to common tasks

This admin portal provides complete control over the Zoroz laundry service platform, enabling efficient order management and user administration.
