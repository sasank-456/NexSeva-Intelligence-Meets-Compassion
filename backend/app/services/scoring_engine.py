from pydantic import BaseModel
import random

class NeedPulseInput(BaseModel):
    reporter: str
    ward: str
    affected_families: int
    crisis_type: str
    needs: list[str]

class ScoringEngine:
    def calculate_surge_score(self, data: NeedPulseInput) -> dict:
        """
        Takes in standardized JSON and outputs priority surge score.
        S = (U × 0.40) + (P × 0.30) + (R × 0.20) + (V × 0.10) + Δweather + Δsocial
        """
        # Base Urgency (U)
        base_urgency = 0.5
        ctype = data.crisis_type.lower()
        if ctype in ["cyclone", "flood"]: base_urgency = 0.95
        elif ctype in ["fire", "medical"]: base_urgency = 0.85
        elif ctype in ["food_shortage"]: base_urgency = 0.70
            
        # Population factor (P) maxes at 200 families (~1000 people)
        pop_score = min(data.affected_families / 200.0, 1.0)
        
        # Resource Scarcity (R) Based on number of needs
        res_gap = min(len(data.needs) / 5.0, 1.0) 
        
        # Volunteer Gap (V) simulated
        vol_gap = 0.75
        
        # External Signals (Δweather, Δsocial)
        delta = 0.05 if (ctype == "cyclone" or ctype == "flood") else 0.0
        
        # Algorithm
        total = (base_urgency * 0.40) + (pop_score * 0.30) + (res_gap * 0.20) + (vol_gap * 0.10) + delta
        score_percentage = int(min(total * 100, 100))
        
        severity = "low"
        if score_percentage >= 80: severity = "critical"
        elif score_percentage >= 60: severity = "high"
        elif score_percentage >= 40: severity = "moderate"
            
        return {
            "score": score_percentage,
            "severity": severity,
            "breakdown": {
                "urgency": int(base_urgency * 100),
                "population": int(pop_score * 100),
                "resource_lack": int(res_gap * 100),
                "volunteer_gap": int(vol_gap * 100)
            }
        }

engine = ScoringEngine()
