from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth as auth_router
from routers import pricing as pricing_router
from routers import users as users_router
from routers import orders as orders_router
from routers import addresses as addresses_router
from routers import location as location_router

# Admin routes
from admin_routers import admin_auth, admin_orders, admin_users
from sqlalchemy import text
from db import engine
from db import Base
from core.config import settings
from security import hash_password
from models import User


def create_app() -> FastAPI:
    app = FastAPI(title="Zoroz API", version="1.0.0")

    # CORS middleware for admin frontend
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000", "http://localhost:5173", "http://localhost:3001"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health_check():
        return {"status": "ok", "service": "Zoroz"}

    @app.get("/admin/health")
    def admin_health_check():
        return {"status": "ok", "service": "Zoroz Admin API"}

    @app.on_event("startup")
    def on_startup():
        # Create tables if not present
        Base.metadata.create_all(bind=engine)

        # Lightweight migrations for added user columns (PostgreSQL)
        with engine.begin() as conn:
            # Add columns if missing
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name varchar NULL"))
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name varchar NULL"))
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS mobile varchar NULL"))
            # Role columns for admin support
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false"))
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS is_superadmin boolean NOT NULL DEFAULT false"))
            # Add created_at column for admin functionality
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at timestamp NOT NULL DEFAULT NOW()"))
            # Ensure index/uniqueness on mobile
            conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ux_users_mobile ON users(mobile) WHERE mobile IS NOT NULL"))

            # Orders new scheduling columns
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS scheduled_pickup_at timestamp NULL"))
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS scheduled_delivery_at timestamp NULL"))
            # Add decline reason column
            conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS decline_reason varchar NULL"))
            # Helpful indexes
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_orders_user_created ON orders(user_id, created_at DESC)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_orders_status ON orders(status)"))

        # Seed super admin if configured
        if settings.superadmin_email and settings.superadmin_password:
            from db import SessionLocal
            db = SessionLocal()
            try:
                existing = db.query(User).filter(User.email == settings.superadmin_email).first()
                if not existing:
                    user = User(
                        email=settings.superadmin_email,
                        first_name="Super",
                        last_name="Admin",
                        password_hash=hash_password(settings.superadmin_password),
                        is_admin=True,
                        is_superadmin=True,
                    )
                    db.add(user)
                    db.commit()
            finally:
                db.close()

    app.include_router(auth_router.router)
    app.include_router(pricing_router.router)
    app.include_router(users_router.router)
    app.include_router(orders_router.router)
    app.include_router(addresses_router.router)
    app.include_router(location_router.router)
    
    # Admin routes
    app.include_router(admin_auth.router)
    app.include_router(admin_orders.router)
    app.include_router(admin_users.router)

    return app


app = create_app()

