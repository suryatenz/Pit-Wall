from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
import app.ml.predictor as predictor
from app.services.data_loader import load_full_results

router = APIRouter(prefix="/predict", tags=["Prediction"])


class RaceEntry(BaseModel):
    driverId: int
    constructorId: int
    circuitId: int
    grid: int
    year: int
    driverName: str = ""
    teamName: str = ""


class PredictRequest(BaseModel):
    entries: List[RaceEntry]


@router.post("/race")
def predict_race_result(request: PredictRequest):
    if predictor._model is None:
        raise HTTPException(
            status_code=503,
            detail="ML model not loaded. POST /api/ml/train first."
        )
    entries = [e.model_dump() for e in request.entries]
    try:
        results = predictor.predict_race(entries, load_full_results())
        return {"predictions": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
