from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.api.v1.farm import get_own_farm
from app.database import get_db
from app.models.crop import Crop
from app.models.product import Product
from app.models.user import User
from app.schemas.product import (
    ProductCreate,
    ProductListResponse,
    ProductResponse,
    ProductUpdate,
)

router = APIRouter(prefix="/api/v1/products", tags=["Products"])


def get_own_product(db: Session, product_id: int, user: User) -> Product:
    product = db.scalar(
        select(Product).where(Product.id == product_id, Product.seller_id == user.id)
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    farm = get_own_farm(db, payload.farm_id, current_user)
    if not db.get(Crop, payload.crop_id):
        raise HTTPException(status_code=404, detail="Crop not found")
    product = Product(
        **payload.model_dump(),
        seller_id=current_user.id,
        district=farm.district,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("", response_model=ProductListResponse)
def list_products(
    crop_id: int | None = None,
    district: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Product).where(Product.status == "active")
    if crop_id:
        query = query.where(Product.crop_id == crop_id)
    if district:
        query = query.where(func.lower(Product.district) == district.lower())
    if min_price is not None:
        query = query.where(Product.price_per_quintal >= min_price)
    if max_price is not None:
        query = query.where(Product.price_per_quintal <= max_price)

    total = db.scalar(select(func.count()).select_from(query.subquery()))
    items = db.scalars(
        query.order_by(Product.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return ProductListResponse(items=items, total=total, page=page, page_size=page_size)


@router.get("/mine", response_model=list[ProductResponse])
def my_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    return db.scalars(
        select(Product).where(Product.seller_id == current_user.id).order_by(Product.id)
    ).all()


@router.patch("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("farmer")),
):
    product = get_own_product(db, product_id, current_user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    db.commit()
    db.refresh(product)
    return product