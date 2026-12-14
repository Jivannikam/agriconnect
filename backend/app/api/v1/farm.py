from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.database import get_db
from app.models.farm import Farm
from app.models.user import User
from app.schemas.farm import FarmCreate, FarmResponse, FarmUpdate

router = APIRouter(prefix="/api/v1/farms", tags=["Farms"])


def get_own_farm(db: Session, farm_id: int, user: User) -> Farm:
    farm = db.scalar(
        select(Farm).where(Farm.id == farm_id, Farm.owner_id == user.id)
    )
    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found")
    return farm


@router.post("", response_model=FarmResponse, status_code=status.HTTP_201_CREATED)
def create_farm(
    payload: FarmCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = Farm(**payload.model_dump(), owner_id=current_user.id)
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return farm


@router.get("", response_model=list[FarmResponse])
def list_my_farms(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    return db.scalars(
        select(Farm).where(Farm.owner_id == current_user.id).order_by(Farm.id)
    ).all()


@router.get("/{farm_id}", response_model=FarmResponse)
def get_farm(
    farm_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    return get_own_farm(db, farm_id, current_user)


@router.patch("/{farm_id}", response_model=FarmResponse)
def update_farm(
    farm_id: int,
    payload: FarmUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = get_own_farm(db, farm_id, current_user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(farm, field, value)
    db.commit()
    db.refresh(farm)
    return farm


@router.delete("/{farm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_farm(
    farm_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = get_own_farm(db, farm_id, current_user)
    db.delete(farm)
    db.commit()
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.database import get_db
from app.models.farm import Farm
from app.models.user import User
from app.schemas.farm import FarmCreate, FarmResponse, FarmUpdate

router = APIRouter(prefix="/api/v1/farms", tags=["Farms"])


def get_own_farm(db: Session, farm_id: int, user: User) -> Farm:
    farm = db.scalar(
        select(Farm).where(Farm.id == farm_id, Farm.owner_id == user.id)
    )
    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found")
    return farm


@router.post("", response_model=FarmResponse, status_code=status.HTTP_201_CREATED)
def create_farm(
    payload: FarmCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = Farm(**payload.model_dump(), owner_id=current_user.id)
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return farm


@router.get("", response_model=list[FarmResponse])
def list_my_farms(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    return db.scalars(
        select(Farm).where(Farm.owner_id == current_user.id).order_by(Farm.id)
    ).all()


@router.get("/{farm_id}", response_model=FarmResponse)
def get_farm(
    farm_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    return get_own_farm(db, farm_id, current_user)


@router.patch("/{farm_id}", response_model=FarmResponse)
def update_farm(
    farm_id: int,
    payload: FarmUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = get_own_farm(db, farm_id, current_user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(farm, field, value)
    db.commit()
    db.refresh(farm)
    return farm


@router.delete("/{farm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_farm(
    farm_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = get_own_farm(db, farm_id, current_user)
    db.delete(farm)
    db.commit()