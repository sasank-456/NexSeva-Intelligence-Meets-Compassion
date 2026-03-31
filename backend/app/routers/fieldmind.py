from fastapi import APIRouter, HTTPException, File, UploadFile
from pydantic import BaseModel
import os
import json

router = APIRouter()

class TextReport(BaseModel):
    reporter_name: str
    ward: str
    families_affected: int
    crisis_type: str
    needs: list[str]
    notes: str
    severity_estimate: str
    location: str

@router.post("/text")
async def process_text_report(report: TextReport):
    """
    Ingests text based field report.
    Returns the structured CrisisReport JSON.
    """
    # In a real app we would pass 'notes' to Claude or another LLM 
    # to standardize, but here we construct the object directly.
    return {
        "status": "success",
        "data": {
            "source": "text",
            "reporter": report.reporter_name,
            "ward": report.ward,
            "affected_families": report.families_affected,
            "crisis_type": report.crisis_type,
            "needs": report.needs,
            "original_notes": report.notes,
            "location_raw": report.location
        }
    }

@router.post("/voice")
async def process_voice_report(file: UploadFile = File(...)):
    """
    Ingests voice report, uses Sarvam AI/Whisper to transcribe,
    then Claude to extract JSON.
    """
    # Simulate transcription
    transcript = "This is a simulated transcription from Sarvam AI for the audio file."
    return {
        "status": "success",
        "transcript": transcript,
        "data": {
            "source": "voice",
            "crisis_type": "unknown", # to be handled by NeedPulse/Claude
            "needs": [],
            "original_notes": transcript
        }
    }

@router.post("/image")
async def process_image_report(file: UploadFile = File(...)):
    """
    Ingests image, uses Claude Vision to extract metadata.
    """
    return {
        "status": "success",
        "message": "Image processed via Claude Vision simulation",
        "data": {
            "source": "image",
            "crisis_type": "flood", # mock
            "needs": ["rescue"] # mock
        }
    }
