from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class OrderCreate(BaseModel):
    product_id: int
    quantity_quintals: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


class OrderStatusUpdate(BaseModel):
    status: Literal["accepted", "rejected", "shipped", "delivered", "cancelled"]


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_title: str | None = None
    buyer_id: int
    seller_id: int
    quantity_quintals: Decimal
    price_per_quintal: Decimal
    total_amount: Decimal
    status: str
    created_at: datetime