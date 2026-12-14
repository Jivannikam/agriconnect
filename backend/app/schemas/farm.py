from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class FarmCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    village: str = Field(min_length=2, max_length=100)
    district: str = Field(min_length=2, max_length=100)
    state: str = Field(default="Maharashtra", max_length=100)
    area_acres: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    soil_type: str | None = Field(default=None, max_length=50)


class FarmUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    village: str | None = Field(default=None, min_length=2, max_length=100)
    district: str | None = Field(default=None, min_length=2, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    area_acres: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    soil_type: str | None = Field(default=None, max_length=50)


class FarmResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    name: str
    village: str
    district: str
    state: str
    area_acres: Decimal
    soil_type: str | None
    created_at: datetime