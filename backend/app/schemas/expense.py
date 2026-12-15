from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ExpenseCategory = Literal["seeds", "fertilizer", "pesticide", "labour", "irrigation", "machinery", "other"]


class ExpenseCreate(BaseModel):
    category: ExpenseCategory
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    expense_date: date
    description: str | None = Field(default=None, max_length=255)


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    crop_cycle_id: int
    category: str
    amount: Decimal
    expense_date: date
    description: str | None
    created_at: datetime