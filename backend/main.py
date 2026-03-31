from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.routers import fieldmind, needpulse, crisisgrid, karmadao

app = FastAPI(
    title="SevakOS Neural Engine API",
    description="Backend API for the 4-layer community relief system",
    version="2.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev/hackathon
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(fieldmind.router, prefix="/api/fieldmind", tags=["FieldMind"])
app.include_router(needpulse.router, prefix="/api/needpulse", tags=["NeedPulse"])
app.include_router(crisisgrid.router, prefix="/api/crisisgrid", tags=["CrisisGrid"])
app.include_router(karmadao.router, prefix="/api/karmadao", tags=["KarmaDAO"])

@app.get("/api/health")
async def health_check():
    return {
        "status": "operational",
        "layers": {
            "fieldmind": "online",
            "needpulse": "online",
            "crisisgrid": "online",
            "karmadao": "online"
        }
    }
