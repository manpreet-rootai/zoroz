from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, and_
from typing import List, Optional
from datetime import datetime

from db import get_db
from models import Order, User, OrderEvent
from schemas import OrderRead, OrderStatus, OrderDeclineRequest, OrderDeclineResponse
from deps import get_current_user
from email_service import send_order_status_email, send_order_declined_email

router = APIRouter(prefix="/admin/orders", tags=["admin-orders"])


def require_admin(current_user: User = Depends(get_current_user)):
    """Dependency to require admin access"""
    if not current_user.is_admin and not current_user.is_superadmin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


@router.get("/", response_model=List[OrderRead])
def get_all_orders(
    skip: int = 0,
    limit: int = 50,
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Get all orders with filtering and pagination"""
    query = db.query(Order)
    
    # Filter by status
    if status:
        query = query.filter(Order.status == status)
    
    # Search by order ID or customer email
    if search:
        query = query.join(User).filter(
            (Order.id.like(f"%{search}%")) |
            (User.email.like(f"%{search}%")) |
            (User.first_name.like(f"%{search}%")) |
            (User.last_name.like(f"%{search}%"))
        )
    
    orders = query.order_by(desc(Order.created_at)).offset(skip).limit(limit).all()
    
    # Convert cents to dollars for response
    for order in orders:
        order.delivery_cost_dollars = order.delivery_cost_cents / 100.0
        order.wash_press_cost_dollars = order.wash_press_cost_cents / 100.0
        order.dry_clean_cost_dollars = order.dry_clean_cost_cents / 100.0
        order.total_cost_dollars = order.total_cost_cents / 100.0
    
    return orders


@router.get("/{order_id}", response_model=OrderRead)
def get_order_details(
    order_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Get detailed order information"""
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    # Convert cents to dollars
    order.delivery_cost_dollars = order.delivery_cost_cents / 100.0
    order.wash_press_cost_dollars = order.wash_press_cost_cents / 100.0
    order.dry_clean_cost_dollars = order.dry_clean_cost_cents / 100.0
    order.total_cost_dollars = order.total_cost_cents / 100.0
    
    return order


@router.patch("/{order_id}/status")
def update_order_status(
    order_id: int,
    status_update: dict,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Update order status"""
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    new_status = status_update.get("status")
    note = status_update.get("note", "")
    
    if not new_status:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Status is required")
    
    # Validate status
    valid_statuses = [s.value for s in OrderStatus]
    if new_status not in valid_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}"
        )
    
    # Update order status
    old_status = order.status
    order.status = new_status
    
    # Create order event
    event = OrderEvent(
        order_id=order.id,
        status=new_status,
        note=note or f"Status changed from {old_status} to {new_status} by admin"
    )
    
    db.add(order)
    db.add(event)
    db.commit()
    db.refresh(order)
    
    # Send email notification to customer
    try:
        customer = db.get(User, order.user_id)
        if customer:
            send_order_status_email(customer.email, order.id, new_status)
    except Exception as e:
        print(f"Failed to send email notification: {e}")
    
    return {
        "message": "Order status updated successfully",
        "order_id": order.id,
        "old_status": old_status,
        "new_status": new_status
    }


@router.post("/{order_id}/accept")
def accept_order(
    order_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Accept an order (change status to picked_up)"""
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    if order.status != "waiting_for_acceptance":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Order can only be accepted from 'waiting_for_acceptance' status"
        )
    
    # Update status to picked_up
    order.status = "picked_up"
    
    # Create order event
    event = OrderEvent(
        order_id=order.id,
        status="picked_up",
        note=f"Order accepted by admin {admin_user.email}"
    )
    
    db.add(order)
    db.add(event)
    db.commit()
    db.refresh(order)
    
    # Send email notification
    try:
        customer = db.get(User, order.user_id)
        if customer:
            send_order_status_email(customer.email, order.id, "picked_up")
    except Exception as e:
        print(f"Failed to send email notification: {e}")
    
    return {
        "message": "Order accepted successfully",
        "order_id": order.id,
        "status": "picked_up"
    }


@router.get("/{order_id}/events")
def get_order_events(
    order_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Get order event history"""
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    events = db.query(OrderEvent).filter(OrderEvent.order_id == order_id).order_by(OrderEvent.created_at).all()
    
    return {
        "order_id": order_id,
        "events": [
            {
                "id": event.id,
                "status": event.status,
                "note": event.note,
                "created_at": event.created_at.isoformat()
            }
            for event in events
        ]
    }


@router.get("/stats/summary")
def get_orders_summary(
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin)
):
    """Get orders summary statistics"""
    total_orders = db.query(Order).count()
    
    status_counts = {}
    for status in [s.value for s in OrderStatus]:
        count = db.query(Order).filter(Order.status == status).count()
        status_counts[status] = count
    
    # Recent orders (last 7 days)
    from datetime import datetime, timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_orders = db.query(Order).filter(Order.created_at >= week_ago).count()
    
    # Total revenue
    total_revenue_cents = db.query(Order).with_entities(
        db.func.sum(Order.total_cost_cents)
    ).scalar() or 0
    total_revenue_dollars = total_revenue_cents / 100.0
    
    return {
        "total_orders": total_orders,
        "recent_orders_7_days": recent_orders,
        "total_revenue_dollars": round(total_revenue_dollars, 2),
        "status_breakdown": status_counts
    }


@router.post("/{order_id}/decline", response_model=OrderDeclineResponse)
def decline_order(
    order_id: int,
    decline_data: OrderDeclineRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Decline an order with a reason"""
    # Get the order
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    # Check if order can be declined (only pending orders)
    if order.status not in ["waiting_for_acceptance"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Cannot decline order with status: {order.status}"
        )
    
    # Update order status and decline reason
    order.status = "declined"
    order.decline_reason = decline_data.reason
    
    # Create order event
    event = OrderEvent(
        order_id=order.id,
        status="declined",
        note=f"Order declined by admin: {decline_data.reason}"
    )
    db.add(event)
    
    db.commit()
    db.refresh(order)
    
    # Send email notification to customer
    try:
        send_order_declined_email(
            to_email=order.user.email,
            order_id=order.id,
            reason=decline_data.reason,
            customer_name=f"{order.user.first_name or ''} {order.user.last_name or ''}".strip() or None,
        )
    except Exception as e:
        # Log error but don't fail the request
        print(f"Failed to send decline email: {e}")
    
    return OrderDeclineResponse(
        id=order.id,
        status=order.status,
        decline_reason=order.decline_reason,
        updated_at=datetime.utcnow()
    )
