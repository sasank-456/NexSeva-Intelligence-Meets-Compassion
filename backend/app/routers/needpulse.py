from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

class NeedPulseInput(BaseModel):
    reporter: str
    ward: str
    affected_families: int
    crisis_type: str
    needs: list[str]
    original_notes: str

@router.post("/score")
async def calculate_surge_score(data: NeedPulseInput):
    """
    Takes in standardized JSON and outputs priority surge score.
    S = (U × 0.40) + (P × 0.30) + (R × 0.20) + (V × 0.10) + Δweather + Δsocial
    """
    
    # Simple Mock Scoring:
    # 1. Base Score depending on Type
    base_urgency = 0.5
    if data.crisis_type.lower() in ["flood", "cyclone", "fire", "medical"]:
        base_urgency = 0.9
        
    # 2. Population factor
    pop_score = min(data.affected_families / 100.0, 1.0) # maxes at 100+
    
    # 3. Resource & Volunteer Gap mock
    res_gap = 0.7 # Need more resources 
    vol_gap = 0.8
    
    total = (base_urgency * 0.40) + (pop_score * 0.30) + (res_gap * 0.20) + (vol_gap * 0.10)
    score_percentage = int(total * 100)
    
    severity = "low"
    if score_percentage >= 80:
        severity = "critical"
    elif score_percentage >= 60:
        severity = "high"
    elif score_percentage >= 40:
        severity = "moderate"
        
    return {
        "status": "scored",
        "ward": data.ward,
        "score": score_percentage,
        "severity": severity,
        "breakdown": {
            "urgency": int(base_urgency * 100),
            "population": int(pop_score * 100),
            "resource_lack": int(res_gap * 100),
            "volunteer_gap": int(vol_gap * 100)
        }
    }

@router.get("/signals")
async def get_external_signals():
    """
    Fetches external mock signals (IMD, etc.)
    """
    return {
        "weather": {"type": "cyclone_warning", "severity": 0.85},
        "social": {"type": "tweets_count", "volume": 1400},
        "resource_db": {"type": "food_packets", "availability": "critical_low"}
    }
