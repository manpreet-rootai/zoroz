from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from db import get_db, engine
from models import User
from schemas import (
    UserCreate, UserRead, LoginRequest, TokenPair, RefreshRequest,
    PasswordResetRequest, PasswordResetVerify, PasswordResetComplete, ChangePasswordRequest,
    PasswordResetRequestV2, PasswordResetVerifyV2, PasswordResetCompleteV2,
)
from security import hash_password, verify_password, create_token, decode_token
from core.config import get_access_expiry, get_refresh_expiry
from db import Base
from email_service import send_welcome_email
from fastapi.security import OAuth2PasswordRequestForm
from models import PasswordReset, User
from datetime import datetime, timedelta
import secrets
from sqlalchemy.orm import Session
import deps


# Ensure tables exist
Base.metadata.create_all(bind=engine)


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    if payload.mobile:
        existing_mobile = db.query(User).filter(User.mobile == payload.mobile).first()
        if existing_mobile:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Mobile already registered")
    user = User(
        email=payload.email,
        first_name=payload.first_name,
        last_name=payload.last_name,
        mobile=payload.mobile,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    # send welcome email; log failure as 200 OK
    try:
        ok = send_welcome_email(user.email, user.first_name)
        if not ok:
            print(f"[email] welcome email not sent (config missing?) host={bool(getattr(__import__('core.config').core.config.settings, 'smtp_host', None))} from={bool(getattr(__import__('core.config').core.config.settings, 'smtp_from_email', None))}")
    except Exception as e:
        print(f"[email] welcome email error: {e}")
    return user


@router.post("/login", response_model=TokenPair)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    email = form_data.username
    password = form_data.password
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    # include role flags in token subject for client-side convenience
    access = create_token(str(user.id), get_access_expiry(), token_type="access")
    refresh = create_token(str(user.id), get_refresh_expiry(), token_type="refresh")
    return TokenPair(access_token=access, refresh_token=refresh)


@router.post("/refresh", response_model=TokenPair)
def refresh_tokens(payload: RefreshRequest):
    data = decode_token(payload.refresh_token)
    if not data or data.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    subject = data.get("sub")
    access = create_token(subject, get_access_expiry(), token_type="access")
    refresh = create_token(subject, get_refresh_expiry(), token_type="refresh")
    return TokenPair(access_token=access, refresh_token=refresh)


@router.post("/password/request-reset")
def request_password_reset(payload: PasswordResetRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        # Do not reveal if email exists
        return {"message": "If the email exists, an OTP has been sent"}
    otp = f"{secrets.randbelow(1000000):06d}"
    print(f"Generated OTP for {payload.email}: {otp}")  # Debug log
    expires_at = datetime.utcnow() + timedelta(minutes=10)
    reset = PasswordReset(email=payload.email, otp_code=otp, expires_at=expires_at, used=False)
    db.add(reset)
    db.commit()
    print(f"Stored OTP in database: {otp}")  # Debug log
    try:
        from email_service import send_reset_otp_email
        email_sent = send_reset_otp_email(payload.email, otp)
        if email_sent:
            print(f"Email sent successfully with OTP: {otp}")  # Debug log
        else:
            print(f"Email sending failed - SMTP not configured, but OTP is: {otp}")  # Debug log
    except Exception as e:
        print(f"Email sending failed: {e}, but OTP is: {otp}")  # Debug log
        pass
    return {"message": "If the email exists, an OTP has been sent"}


@router.post("/password/verify-otp")
def verify_password_reset(payload: PasswordResetVerify, db: Session = Depends(get_db)):
    print(f"Received payload: {payload}")  # Debug log
    print(f"Payload type: {type(payload)}")  # Debug log
    print(f"Payload dict: {payload.__dict__}")  # Debug log
    
    # Clean and validate OTP
    otp_code = payload.otp_code.strip()
    print(f"Verifying OTP for {payload.email}: '{otp_code}' (len: {len(otp_code)})")  # Debug log
    
    # Validate OTP format (should be 6 digits)
    if not otp_code.isdigit() or len(otp_code) != 6:
        print(f"Invalid OTP format: {otp_code}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP must be 6 digits")
    
    # Check all password resets for this email
    all_resets = db.query(PasswordReset).filter(PasswordReset.email == payload.email).all()
    print(f"All resets for {payload.email}: {[(r.otp_code, r.used, r.expires_at, r.created_at) for r in all_resets]}")
    
    current_time = datetime.utcnow()
    print(f"Current time: {current_time}")
    
    # Try exact match
    reset = db.query(PasswordReset).filter(
        PasswordReset.email == payload.email,
        PasswordReset.otp_code == otp_code,
        PasswordReset.used.is_(False),
        PasswordReset.expires_at > current_time,
    ).order_by(PasswordReset.id.desc()).first()
    
    print(f"Found reset: {reset}")
    if not reset:
        print(f"No matching reset found for OTP: {otp_code}")
        # Let's try without the time check to see if that's the issue
        reset_no_time = db.query(PasswordReset).filter(
            PasswordReset.email == payload.email,
            PasswordReset.otp_code == otp_code,
            PasswordReset.used.is_(False),
        ).order_by(PasswordReset.id.desc()).first()
        print(f"Reset without time check: {reset_no_time}")
        if reset_no_time:
            print(f"Reset expires at: {reset_no_time.expires_at}, Current time: {current_time}")
            print(f"Time difference: {(reset_no_time.expires_at - current_time).total_seconds()} seconds")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired OTP")
    return {"message": "OTP valid"}


@router.post("/password/reset")
def complete_password_reset(payload: PasswordResetComplete, db: Session = Depends(get_db)):
    # Clean and validate OTP
    otp_code = payload.otp_code.strip()
    print(f"Completing password reset for {payload.email} with OTP: '{otp_code}'")
    
    # Validate OTP format (should be 6 digits)
    if not otp_code.isdigit() or len(otp_code) != 6:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP must be 6 digits")
    
    reset = db.query(PasswordReset).filter(
        PasswordReset.email == payload.email,
        PasswordReset.otp_code == otp_code,
        PasswordReset.used.is_(False),
        PasswordReset.expires_at > datetime.utcnow(),
    ).order_by(PasswordReset.id.desc()).first()
    
    if not reset:
        print(f"No matching reset found for OTP: {otp_code}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired OTP")
    
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    user.password_hash = hash_password(payload.new_password)
    reset.used = True
    db.add_all([user, reset])
    db.commit()
    print(f"Password successfully updated for {payload.email}")
    return {"message": "Password updated"}


# V2 password reset endpoints
@router.post("/password/v2/request")
def request_password_reset_v2(payload: PasswordResetRequestV2, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        return {"message": "If the email exists, an OTP has been sent"}
    otp = f"{secrets.randbelow(1000000):06d}"
    expires_at = datetime.utcnow() + timedelta(minutes=10)
    reset = PasswordReset(email=payload.email, otp_code=otp, expires_at=expires_at, used=False)
    db.add(reset)
    db.commit()
    try:
        from email_service import send_reset_otp_email
        send_reset_otp_email(payload.email, otp)
    except Exception:
        pass
    return {"message": "If the email exists, an OTP has been sent"}


@router.post("/password/v2/verify")
def verify_password_reset_v2(payload: PasswordResetVerifyV2, db: Session = Depends(get_db)):
    otp_code = payload.otp_code.strip()
    reset = db.query(PasswordReset).filter(
        PasswordReset.email == payload.email,
        PasswordReset.otp_code == otp_code,
        PasswordReset.used.is_(False),
        PasswordReset.expires_at > datetime.utcnow(),
    ).order_by(PasswordReset.id.desc()).first()
    if not reset:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired OTP")
    return {"message": "OTP valid"}


@router.post("/password/v2/complete")
def complete_password_reset_v2(payload: PasswordResetCompleteV2, db: Session = Depends(get_db)):
    otp_code = payload.otp_code.strip()
    reset = db.query(PasswordReset).filter(
        PasswordReset.email == payload.email,
        PasswordReset.otp_code == otp_code,
        PasswordReset.used.is_(False),
        PasswordReset.expires_at > datetime.utcnow(),
    ).order_by(PasswordReset.id.desc()).first()
    if not reset:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired OTP")
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.password_hash = hash_password(payload.new_password)
    reset.used = True
    db.add_all([user, reset])
    db.commit()
    return {"message": "Password updated"}


@router.post("/change-password")
def change_password(payload: ChangePasswordRequest, db: Session = Depends(get_db), user_id: int = Depends(deps.get_current_user_id)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if not verify_password(payload.old_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Old password incorrect")
    user.password_hash = hash_password(payload.new_password)
    db.add(user)
    db.commit()
    return {"message": "Password changed"}


@router.get("/debug/password-resets/{email}")
def debug_password_resets(email: str, db: Session = Depends(get_db)):
    """Debug endpoint to check password resets for an email"""
    resets = db.query(PasswordReset).filter(PasswordReset.email == email).all()
    current_time = datetime.utcnow()
    
    return {
        "email": email,
        "current_time": current_time.isoformat(),
        "resets": [
            {
                "id": r.id,
                "otp_code": r.otp_code,
                "used": r.used,
                "created_at": r.created_at.isoformat(),
                "expires_at": r.expires_at.isoformat(),
                "is_expired": r.expires_at <= current_time,
                "time_remaining_seconds": (r.expires_at - current_time).total_seconds() if r.expires_at > current_time else 0
            }
            for r in resets
        ]
    }


@router.get("/debug/latest-otp/{email}")
def get_latest_otp(email: str, db: Session = Depends(get_db)):
    """Get the latest OTP for an email (for debugging)"""
    latest_reset = db.query(PasswordReset).filter(
        PasswordReset.email == email,
        PasswordReset.used.is_(False),
        PasswordReset.expires_at > datetime.utcnow()
    ).order_by(PasswordReset.id.desc()).first()
    
    if not latest_reset:
        return {"error": "No valid OTP found"}
    
    return {
        "email": email,
        "otp_code": latest_reset.otp_code,
        "expires_at": latest_reset.expires_at.isoformat(),
        "time_remaining_seconds": (latest_reset.expires_at - datetime.utcnow()).total_seconds()
    }


