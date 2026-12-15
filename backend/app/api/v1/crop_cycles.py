from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.api.v1.farm import get_own_farm
from app.database import get_db
from app.models.crop import Crop, CropCycle
from app.models.user import User
from app.schemas.crop import CropCycleCreate, CropCycleResponse, CropCycleUpdate

router = APIRouter(prefix="/api/v1/farms/{farm_id}/crop-cycles", tags=["Crop Cycles"])


def get_own_cycle(db: Session, farm_id: int, cycle_id: int, user: User) -> CropCycle:
    farm = get_own_farm(db, farm_id, user)
    cycle = db.scalar(
        select(CropCycle).where(CropCycle.id == cycle_id, CropCycle.farm_id == farm.id)
    )
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found")
    return cycle


@router.post("", response_model=CropCycleResponse, status_code=status.HTTP_201_CREATED)
def create_cycle(
    farm_id: int,
    payload: CropCycleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = get_own_farm(db, farm_id, current_user)
    if not db.get(Crop, payload.crop_id):
        raise HTTPException(status_code=404, detail="Crop not found")
    cycle = CropCycle(**payload.model_dump(), farm_id=farm.id)
    db.add(cycle)
    db.commit()
    db.refresh(cycle)
    return cycle


@router.get("", response_model=list[CropCycleResponse])
def list_cycles(
    farm_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = get_own_farm(db, farm_id, current_user)
    return db.scalars(
        select(CropCycle).where(CropCycle.farm_id == farm.id).order_by(CropCycle.id)
    ).all()


@router.patch("/{cycle_id}", response_model=CropCycleResponse)
def update_cycle(
    farm_id: int,
    cycle_id: int,
    payload: CropCycleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    cycle = get_own_cycle(db, farm_id, cycle_id, current_user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(cycle, field, value)
    db.commit()
    db.refresh(cycle)
    return cycle