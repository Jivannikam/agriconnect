from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class CropCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    category: str = Field(min_length=2, max_length=50)
    season: str | None = Field(default=None, max_length=50)


class CropResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    season: str | None
    created_at: datetime


CycleStatus = Literal["planned", "growing", "harvested"]


class CropCycleCreate(BaseModel):
    crop_id: int
    sowing_date: date
    expected_harvest_date: date | None = None
    area_acres: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


class CropCycleUpdate(BaseModel):
    expected_harvest_date: date | None = None
    actual_harvest_date: date | None = None
    yield_quintals: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    status: CycleStatus | None = None


class CropCycleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    farm_id: int
    crop_id: int
    sowing_date: date
    expected_harvest_date: date | None
    actual_harvest_date: date | None
    area_acres: Decimal
    yield_quintals: Decimal | None
    status: str
    created_at: datetime