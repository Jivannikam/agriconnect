from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.database import get_db
from app.models.crop import Crop
from app.models.user import User
from app.schemas.crop import CropCreate, CropResponse

router = APIRouter(prefix="/api/v1/crops", tags=["Crops"])


@router.post("", response_model=CropResponse, status_code=status.HTTP_201_CREATED)
def create_crop(
    payload: CropCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    existing = db.scalar(select(Crop).where(Crop.name == payload.name))
    if existing:
        raise HTTPException(status_code=400, detail="Crop already exists")
    crop = Crop(**payload.model_dump())
    db.add(crop)
    db.commit()
    db.refresh(crop)
    return crop


@router.get("", response_model=list[CropResponse])
def list_crops(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.scalars(select(Crop).order_by(Crop.name)).all()