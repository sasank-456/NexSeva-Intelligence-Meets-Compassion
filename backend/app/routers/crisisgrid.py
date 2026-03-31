from fastapi import APIRouter

router = APIRouter()

@router.get("/wards")
def get_wards():
    """
    Returns geojson data for the wards with attached surge scores.
    """
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {
                    "ward_id": "W12",
                    "surge_score": 85,
                    "severity": "critical",
                    "incidents": 3
                },
                "geometry": {
                    "type": "Point",
                    "coordinates": [79.1319, 10.7850]
                }
            }
        ]
    }

@router.post("/deploy_volunteers")
def deploy_volunteers(ward: str, volunteers: int):
    """
    Allocate volunteers to a ward.
    """
    return {
        "status": "success",
        "message": f"Deployed {volunteers} volunteers to {ward}."
    }
