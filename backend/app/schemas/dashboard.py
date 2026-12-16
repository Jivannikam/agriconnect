from decimal import Decimal

from pydantic import BaseModel


class CropProfit(BaseModel):
    crop_id: int
    crop_name: str
    total_expenses: Decimal
    total_sales: Decimal
    profit: Decimal


class ProfitSummary(BaseModel):
    items: list[CropProfit]
    total_expenses: Decimal
    total_sales: Decimal
    total_profit: Decimal


class CategoryExpense(BaseModel):
    category: str
    total: Decimal


class StatusCount(BaseModel):
    status: str
    count: int