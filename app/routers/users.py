from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from deps import get_current_user_id
from db import get_db
from models import User
from schemas import UserRead
from typing import List


router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me")
def read_me(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return {"id": user.id, "email": user.email, "first_name": user.first_name, "last_name": user.last_name, "mobile": user.mobile, "is_admin": user.is_admin, "is_superadmin": user.is_superadmin}


