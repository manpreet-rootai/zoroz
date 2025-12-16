from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional

from db import get_db
from models import User
from schemas import UserRead
from deps import get_current_user

router = APIRouter(prefix="/admin/users", tags=["admin-users"])


def require_admin(current_user: User = Depends(get_current_user)):
    """Dependency to require admin access"""
    if not current_user.is_admin and not current_user.is_superadmin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


@router.get("/", response_model=List[UserRead])
def get_all_users(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    is_admin: Optional[bool] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Get all users with filtering and pagination"""
    query = db.query(User)
    
    # Search by email, name, or mobile
    if search:
        query = query.filter(
            (User.email.like(f"%{search}%")) |
            (User.first_name.like(f"%{search}%")) |
            (User.last_name.like(f"%{search}%")) |
            (User.mobile.like(f"%{search}%"))
        )
    
    # Filter by admin status
    if is_admin is not None:
        query = query.filter(User.is_admin == is_admin)
    
    # Filter by active status
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    
    users = query.order_by(desc(User.created_at)).offset(skip).limit(limit).all()
    return users


@router.get("/{user_id}", response_model=UserRead)
def get_user_details(
    user_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Get detailed user information"""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    return user


@router.patch("/{user_id}/toggle-admin")
def toggle_admin_status(
    user_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Toggle admin status for a user (only superadmin can do this)"""
    if not admin_user.is_superadmin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Only superadmin can modify admin status"
        )
    
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    if user.id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Cannot modify your own admin status"
        )
    
    user.is_admin = not user.is_admin
    db.add(user)
    db.commit()
    db.refresh(user)
    
    return {
        "message": f"User admin status {'enabled' if user.is_admin else 'disabled'}",
        "user_id": user.id,
        "is_admin": user.is_admin
    }


@router.patch("/{user_id}/toggle-active")
def toggle_active_status(
    user_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Toggle active status for a user"""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    if user.id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Cannot deactivate your own account"
        )
    
    user.is_active = not user.is_active
    db.add(user)
    db.commit()
    db.refresh(user)
    
    return {
        "message": f"User account {'activated' if user.is_active else 'deactivated'}",
        "user_id": user.id,
        "is_active": user.is_active
    }


@router.get("/stats/summary")
def get_users_summary(
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Get users summary statistics"""
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    admin_users = db.query(User).filter(User.is_admin == True).count()
    superadmin_users = db.query(User).filter(User.is_superadmin == True).count()
    
    # Recent registrations (last 7 days)
    from datetime import datetime, timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_users = db.query(User).filter(User.created_at >= week_ago).count()
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "inactive_users": total_users - active_users,
        "admin_users": admin_users,
        "superadmin_users": superadmin_users,
        "recent_registrations_7_days": recent_users
    }
