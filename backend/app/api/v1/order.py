from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, require_roles
from app.database import get_db
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.schemas.order import OrderCreate, OrderResponse, OrderStatusUpdate
from sqlalchemy.orm import Session, selectinload

router = APIRouter(prefix="/api/v1/orders", tags=["Orders"])

# current status -> {new status: who may do it}
TRANSITIONS = {
    "placed": {"accepted": "seller", "rejected": "seller", "cancelled": "buyer"},
    "accepted": {"shipped": "seller"},
    "shipped": {"delivered": "seller"},
}


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def place_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("buyer")),
):
    product = db.get(Product, payload.product_id)
    if not product or product.status != "active":
        raise HTTPException(status_code=404, detail="Product not found")
    if payload.quantity_quintals > product.quantity_quintals:
        raise HTTPException(status_code=400, detail="Not enough stock available")

    order = Order(
        product_id=product.id,
        buyer_id=current_user.id,
        seller_id=product.seller_id,
        quantity_quintals=payload.quantity_quintals,
        price_per_quintal=product.price_per_quintal,
        total_amount=payload.quantity_quintals * product.price_per_quintal,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


@router.get("", response_model=list[OrderResponse])
def list_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "buyer":
        query = select(Order).where(Order.buyer_id == current_user.id)
    elif current_user.role == "farmer":
        query = select(Order).where(Order.seller_id == current_user.id)
    else:
        query = select(Order)
    return db.scalars(
        query.options(selectinload(Order.product)).order_by(Order.id.desc())
    ).all()

@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.scalar(
        select(Order).where(Order.id == order_id).with_for_update()
    )
    if not order or current_user.id not in (order.buyer_id, order.seller_id):
        raise HTTPException(status_code=404, detail="Order not found")

    allowed = TRANSITIONS.get(order.status, {})
    new_status = payload.status
    if new_status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot change status from '{order.status}' to '{new_status}'",
        )

    actor = "buyer" if current_user.id == order.buyer_id else "seller"
    if allowed[new_status] != actor:
        raise HTTPException(status_code=403, detail=f"Only the {allowed[new_status]} can do this")

    if new_status == "accepted":
        product = db.scalar(
            select(Product).where(Product.id == order.product_id).with_for_update()
        )
        if order.quantity_quintals > product.quantity_quintals:
            raise HTTPException(status_code=400, detail="Not enough stock to accept")
        product.quantity_quintals -= order.quantity_quintals
        if product.quantity_quintals == 0:
            product.status = "sold_out"

    order.status = new_status
    db.commit()
    db.refresh(order)
    return order