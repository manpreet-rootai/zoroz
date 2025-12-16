from pydantic import BaseModel, EmailStr, Field, constr
from datetime import datetime
from enum import Enum


class UserCreate(BaseModel):
    email: EmailStr
    first_name: str | None = None
    last_name: str | None = None
    mobile: constr(pattern=r"^\+?[1-9]\d{1,14}$") | None = None  # E.164 format
    password: str = Field(min_length=6)


class UserRead(BaseModel):
    id: int
    email: EmailStr
    first_name: str | None = None
    last_name: str | None = None
    mobile: str | None = None
    created_at: datetime | None = None

    class Config:
        from_attributes = True


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class PriceQuoteRequest(BaseModel):
    distance_km: float = Field(ge=0)
    count_wash_press: int = Field(ge=0)
    count_dry_clean: int = Field(ge=0)


class PriceQuoteResponse(BaseModel):
    delivery_cost_dollars: float
    wash_press_cost_dollars: float
    dry_clean_cost_dollars: float
    total_cost_dollars: float


class OrderCreate(BaseModel):
    distance_km: float
    count_wash_press: int
    count_dry_clean: int
    scheduled_pickup_at: datetime | None = None
    scheduled_delivery_at: datetime | None = None


class OrderRead(BaseModel):
    id: int
    user_id: int
    distance_km: float
    count_wash_press: int
    count_dry_clean: int
    delivery_cost_dollars: float | None = None
    wash_press_cost_dollars: float | None = None
    dry_clean_cost_dollars: float | None = None
    total_cost_dollars: float | None = None
    status: str
    scheduled_pickup_at: datetime | None = None
    scheduled_delivery_at: datetime | None = None
    decline_reason: str | None = None

    class Config:
        from_attributes = True


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str = Field(min_length=6)


class OrderStatus(str, Enum):
    waiting_for_acceptance = "waiting_for_acceptance"
    on_the_way_to_pickup = "on_the_way_to_pickup"
    picked_up = "picked_up"
    washing = "washing"
    packing = "packing"
    delivered = "delivered"
    cancelled = "cancelled"


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetVerify(BaseModel):
    email: EmailStr
    otp_code: constr(min_length=6, max_length=6, pattern=r"^\d{6}$")


class PasswordResetComplete(BaseModel):
    email: EmailStr
    otp_code: constr(min_length=6, max_length=6, pattern=r"^\d{6}$")
    new_password: str = Field(min_length=6)


# V2 password reset schemas (kept separate for clean migration)
class PasswordResetRequestV2(BaseModel):
    email: EmailStr


class PasswordResetVerifyV2(BaseModel):
    email: EmailStr
    otp_code: constr(min_length=6, max_length=6, pattern=r"^\d{6}$")


class PasswordResetCompleteV2(BaseModel):
    email: EmailStr
    otp_code: constr(min_length=6, max_length=6, pattern=r"^\d{6}$")
    new_password: str = Field(min_length=6)


class AddressCreate(BaseModel):
    line1: str
    line2: str | None = None
    city: str
    state: str | None = None
    postal_code: str | None = None
    country: str = "US"
    is_default: bool = False


class AddressRead(BaseModel):
    id: int
    user_id: int
    line1: str
    line2: str | None = None
    city: str
    state: str | None = None
    postal_code: str | None = None
    country: str
    is_default: bool

    class Config:
        from_attributes = True


class OrderDeclineRequest(BaseModel):
    reason: str = Field(..., min_length=10, max_length=500, description="Reason for declining the order")


class OrderDeclineResponse(BaseModel):
    id: int
    status: str
    decline_reason: str | None = None
    updated_at: datetime

    class Config:
        from_attributes = True

