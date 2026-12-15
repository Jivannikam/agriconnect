from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ProductCreate(BaseModel):
    farm_id: int
    crop_id: int
    title: str = Field(min_length=3, max_length=150)
    quantity_quintals: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    price_per_quintal: Decimal = Field(gt=0, max_digits=12, decimal_places=2)


class ProductUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=150)
    quantity_quintals: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    price_per_quintal: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    status: Literal["active", "sold_out"] | None = None


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    seller_id: int
    farm_id: int
    crop_id: int
    title: str
    quantity_quintals: Decimal
    price_per_quintal: Decimal
    district: str
    status: str
    created_at: datetime


class ProductListResponse(BaseModel):
    items: list[ProductResponse]
    total: int
    page: int
    page_size: int