from fastapi import APIRouter, HTTPException
from app.services.analytics import get_circuit_stats
from app.services.data_loader import get_available_circuits

router = APIRouter(prefix="/circuits", tags=["Circuits"])


@router.get("/")
def list_circuits():
    return get_available_circuits()


@router.get("/{circuit_id}")
def circuit_stats(circuit_id: int):
    result = get_circuit_stats(circuit_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result
