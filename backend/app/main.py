from fastapi import FastAPI
from app.api.v1.auth import router as auth_router
from app.api.v1.farm import router as farms_router
from app.api.v1.crop import router as crops_router
from app.api.v1.crop_cycles import router as crop_cycles_router
from app.api.v1.expense import router as expense_router
from app.api.v1.product import router as product_router
from app.api.v1.order import router as order_router
from app.api.v1.dashboard import router as dashboard_router
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI(title="Agriconnect API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(farms_router)
app.include_router(crops_router)
app.include_router(expense_router)
app.include_router(crop_cycles_router)
app.include_router(product_router)
app.include_router(order_router)
app.include_router(dashboard_router)

@app.get("/")
def root():
    return {"message": "AgriConnect API is running"}


@app.get("/api/v1/health")
def health_check():
   return {"status": "ok"}