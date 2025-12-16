from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from deps import get_current_user_id
from db import get_db, engine
from db import Base
from models import Order
from pricing import calculate_costs, cents_to_dollars
from schemas import OrderCreate, OrderRead, OrderStatus
from email_service import send_order_created_email, send_order_status_email
from models import User


# Ensure tables exist
Base.metadata.create_all(bind=engine)


router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("/", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    delivery, wash_press, dry_clean, total = calculate_costs(
        distance_km=payload.distance_km,
        count_wash_press=payload.count_wash_press,
        count_dry_clean=payload.count_dry_clean,
    )
    order = Order(
        user_id=user_id,
        distance_km=payload.distance_km,
        count_wash_press=payload.count_wash_press,
        count_dry_clean=payload.count_dry_clean,
        scheduled_pickup_at=None if not getattr(payload, "scheduled_pickup_at", None) else payload.scheduled_pickup_at,
        scheduled_delivery_at=None if not getattr(payload, "scheduled_delivery_at", None) else payload.scheduled_delivery_at,
        delivery_cost_cents=delivery,
        wash_press_cost_cents=wash_press,
        dry_clean_cost_cents=dry_clean,
        total_cost_cents=total,
        status="waiting_for_acceptance",
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    # notify
    user = db.get(User, user_id)
    if user:
        try:
            send_order_created_email(user.email, order.id, order.total_cost_cents)
        except Exception:
            pass
    # attach only dollar fields for response
    order.delivery_cost_dollars = cents_to_dollars(order.delivery_cost_cents)
    order.wash_press_cost_dollars = cents_to_dollars(order.wash_press_cost_cents)
    order.dry_clean_cost_dollars = cents_to_dollars(order.dry_clean_cost_cents)
    order.total_cost_dollars = cents_to_dollars(order.total_cost_cents)
    return order


@router.get("/", response_model=list[OrderRead])
def list_my_orders(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db), skip: int = 0, limit: int = 20):
    skip = max(skip, 0)
    limit = min(max(limit, 1), 100)
    orders = (
        db.query(Order)
        .filter(Order.user_id == user_id)
        .order_by(Order.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    for o in orders:
        o.delivery_cost_dollars = cents_to_dollars(o.delivery_cost_cents)
        o.wash_press_cost_dollars = cents_to_dollars(o.wash_press_cost_cents)
        o.dry_clean_cost_dollars = cents_to_dollars(o.dry_clean_cost_cents)
        o.total_cost_dollars = cents_to_dollars(o.total_cost_cents)
    return orders


@router.get("/{order_id}", response_model=OrderRead)
def get_order(order_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order or order.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    order.delivery_cost_dollars = cents_to_dollars(order.delivery_cost_cents)
    order.wash_press_cost_dollars = cents_to_dollars(order.wash_press_cost_cents)
    order.dry_clean_cost_dollars = cents_to_dollars(order.dry_clean_cost_cents)
    order.total_cost_dollars = cents_to_dollars(order.total_cost_cents)
    return order


ALLOWED_STATUSES = [s.value for s in OrderStatus]


@router.patch("/{order_id}/status", response_model=OrderRead)
def update_order_status(order_id: int, status_value: str, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if status_value not in ALLOWED_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
    order = db.get(Order, order_id)
    if not order or order.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    order.status = status_value
    # track event
    from models import OrderEvent
    event = OrderEvent(order_id=order.id, status=status_value)
    db.add(order)
    db.add(event)
    db.commit()
    db.refresh(order)
    # email notify
    user = db.get(User, user_id)
    if user:
        try:
            send_order_status_email(user.email, order.id, order.status)
        except Exception:
            pass
    return order


@router.post("/{order_id}/cancel", response_model=OrderRead)
def cancel_order(order_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order or order.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if order.status not in ("waiting_for_acceptance", "on_the_way_to_pickup"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Order cannot be cancelled at this stage")
    order.status = "cancelled"
    from models import OrderEvent
    event = OrderEvent(order_id=order.id, status="cancelled", note="Cancelled by user")
    db.add(order)
    db.add(event)
    db.commit()
    db.refresh(order)
    # email notify
    user = db.get(User, user_id)
    if user:
        try:
            send_order_status_email(user.email, order.id, order.status)
        except Exception:
            pass
    # attach dollar fields for response
    order.delivery_cost_dollars = cents_to_dollars(order.delivery_cost_cents)
    order.wash_press_cost_dollars = cents_to_dollars(order.wash_press_cost_cents)
    order.dry_clean_cost_dollars = cents_to_dollars(order.dry_clean_cost_cents)
    order.total_cost_dollars = cents_to_dollars(order.total_cost_cents)
    return order


