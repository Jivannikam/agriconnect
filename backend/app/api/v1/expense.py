from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.api.v1.crop_cycles import get_own_cycle
from app.database import get_db
from app.models.expense import Expense
from app.models.user import User
from app.schemas.expense import ExpenseCreate, ExpenseResponse

router = APIRouter(
    prefix="/api/v1/farms/{farm_id}/crop-cycles/{cycle_id}/expenses",
    tags=["Expenses"],
)


@router.post("", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
def create_expense(
    farm_id: int,
    cycle_id: int,
    payload: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    cycle = get_own_cycle(db, farm_id, cycle_id, current_user)
    expense = Expense(**payload.model_dump(), crop_cycle_id=cycle.id)
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


@router.get("", response_model=list[ExpenseResponse])
def list_expenses(
    farm_id: int,
    cycle_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    cycle = get_own_cycle(db, farm_id, cycle_id, current_user)
    return db.scalars(
        select(Expense).where(Expense.crop_cycle_id == cycle.id).order_by(Expense.expense_date)
    ).all()


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(
    farm_id: int,
    cycle_id: int,
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    cycle = get_own_cycle(db, farm_id, cycle_id, current_user)
    expense = db.scalar(
        select(Expense).where(Expense.id == expense_id, Expense.crop_cycle_id == cycle.id)
    )
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    db.delete(expense)
    db.commit()