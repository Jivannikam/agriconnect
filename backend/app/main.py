from fastapi import FastAPI

app = FastAPI(title="Agriconnect API", version="1.0.0")

@app.get("/")
def root():
    return {"message": "AgriConnect API is running"}


@app.get("/api/v1/health")
def health_check():
    return {"status": "ok"}