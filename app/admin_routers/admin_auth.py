from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordRequestForm

from db import get_db
from models import User
from schemas import UserRead, TokenPair
from security import hash_password, verify_password, create_token, decode_token
from core.config import get_access_expiry, get_refresh_expiry
from deps import get_current_user

router = APIRouter(prefix="/admin/auth", tags=["admin-auth"])


@router.post("/login", response_model=TokenPair)
def admin_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Admin login endpoint - only allows admin users"""
    email = form_data.username
    password = form_data.password
    
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    
    # Check if user is admin or superadmin
    if not user.is_admin and not user.is_superadmin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    
    # Check if user is active
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated")
    
    # Create tokens with admin role info
    access = create_token(str(user.id), get_access_expiry(), token_type="access")
    refresh = create_token(str(user.id), get_refresh_expiry(), token_type="refresh")
    
    return TokenPair(access_token=access, refresh_token=refresh)


@router.post("/refresh", response_model=TokenPair)
def admin_refresh_tokens(payload: dict):
    """Refresh admin tokens"""
    refresh_token = payload.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Refresh token required")
    
    data = decode_token(refresh_token)
    if not data or data.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    
    user_id = data.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    
    # Verify user is still admin
    db = next(get_db())
    try:
        user = db.get(User, int(user_id))
        if not user or (not user.is_admin and not user.is_superadmin):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
        
        access = create_token(str(user.id), get_access_expiry(), token_type="access")
        refresh = create_token(str(user.id), get_refresh_expiry(), token_type="refresh")
        return TokenPair(access_token=access, refresh_token=refresh)
    finally:
        db.close()


@router.get("/me", response_model=UserRead)
def get_admin_profile(current_user: User = Depends(get_current_user)):
    """Get current admin user profile"""
    if not current_user.is_admin and not current_user.is_superadmin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    
    return current_user
