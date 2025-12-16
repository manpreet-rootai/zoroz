from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from deps import get_current_user_id
from db import get_db, engine, Base
from models import Address
from schemas import AddressCreate, AddressRead


Base.metadata.create_all(bind=engine)


router = APIRouter(prefix="/addresses", tags=["addresses"])


@router.post("/", response_model=AddressRead, status_code=status.HTTP_201_CREATED)
def create_address(payload: AddressCreate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if payload.is_default:
        db.query(Address).filter(Address.user_id == user_id, Address.is_default == True).update({Address.is_default: False})
    addr = Address(user_id=user_id, **payload.model_dump())
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr


@router.get("/", response_model=list[AddressRead])
def list_addresses(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db), skip: int = 0, limit: int = 50):
    skip = max(skip, 0)
    limit = min(max(limit, 1), 100)
    return (
        db.query(Address)
        .filter(Address.user_id == user_id)
        .order_by(Address.is_default.desc(), Address.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.patch("/{address_id}", response_model=AddressRead)
def update_address(address_id: int, payload: AddressCreate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    addr = db.get(Address, address_id)
    if not addr or addr.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Address not found")
    if payload.is_default:
        db.query(Address).filter(Address.user_id == user_id, Address.is_default == True).update({Address.is_default: False})
    for k, v in payload.model_dump().items():
        setattr(addr, k, v)
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_address(address_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    addr = db.get(Address, address_id)
    if not addr or addr.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Address not found")
    db.delete(addr)
    db.commit()
    return None

