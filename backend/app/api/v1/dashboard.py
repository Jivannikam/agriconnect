from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.database import get_db
from app.models.crop import Crop, CropCycle
from app.models.expense import Expense
from app.models.farm import Farm
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.schemas.dashboard import (
    CategoryExpense,
    CropProfit,
    ProfitSummary,
    StatusCount,
)

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])


@router.get("/profit-summary", response_model=ProfitSummary)
def profit_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    expense_rows = db.execute(
        select(CropCycle.crop_id, func.coalesce(func.sum(Expense.amount), 0))
        .select_from(Expense)
        .join(CropCycle, Expense.crop_cycle_id == CropCycle.id)
        .join(Farm, CropCycle.farm_id == Farm.id)
        .where(Farm.owner_id == current_user.id)
        .group_by(CropCycle.crop_id)
    ).all()

    sales_rows = db.execute(
        select(Product.crop_id, func.coalesce(func.sum(Order.total_amount), 0))
        .select_from(Order)
        .join(Product, Order.product_id == Product.id)
        .where(Order.seller_id == current_user.id, Order.status == "delivered")
        .group_by(Product.crop_id)
    ).all()

    expenses = {crop_id: total for crop_id, total in expense_rows}
    sales = {crop_id: total for crop_id, total in sales_rows}
    crop_ids = set(expenses) | set(sales)

    names = {}
    if crop_ids:
        names = {
            c.id: c.name
            for c in db.scalars(select(Crop).where(Crop.id.in_(crop_ids))).all()
        }

    items = []
    for crop_id in sorted(crop_ids):
        spent = expenses.get(crop_id, Decimal("0"))
        earned = sales.get(crop_id, Decimal("0"))
        items.append(
            CropProfit(
                crop_id=crop_id,
                crop_name=names.get(crop_id, "Unknown"),
                total_expenses=spent,
                total_sales=earned,
                profit=earned - spent,
            )
        )

    total_expenses = sum((i.total_expenses for i in items), Decimal("0"))
    total_sales = sum((i.total_sales for i in items), Decimal("0"))
    return ProfitSummary(
        items=items,
        total_expenses=total_expenses,
        total_sales=total_sales,
        total_profit=total_sales - total_expenses,
    )


@router.get("/expenses-by-category", response_model=list[CategoryExpense])
def expenses_by_category(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    rows = db.execute(
        select(Expense.category, func.sum(Expense.amount))
        .select_from(Expense)
        .join(CropCycle, Expense.crop_cycle_id == CropCycle.id)
        .join(Farm, CropCycle.farm_id == Farm.id)
        .where(Farm.owner_id == current_user.id)
        .group_by(Expense.category)
        .order_by(func.sum(Expense.amount).desc())
    ).all()
    return [CategoryExpense(category=c, total=t) for c, t in rows]


@router.get("/order-stats", response_model=list[StatusCount])
def order_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Order.status, func.count(Order.id)).group_by(Order.status)
    if current_user.role == "buyer":
        query = query.where(Order.buyer_id == current_user.id)
    elif current_user.role == "farmer":
        query = query.where(Order.seller_id == current_user.id)
    rows = db.execute(query).all()
    return [StatusCount(status=s, count=n) for s, n in rows]