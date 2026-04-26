from fastapi import APIRouter, HTTPException
from app.services.analytics import get_driver_profile, get_head_to_head
from app.services.data_loader import get_available_drivers

router = APIRouter(prefix="/drivers", tags=["Drivers"])


@router.get("/")
def list_drivers():
    """Return all drivers with basic info for dropdowns/search."""
    return get_available_drivers()


@router.get("/{driver_id}/profile")
def driver_profile(driver_id: int):
    result = get_driver_profile(driver_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/compare/{driver1_id}/{driver2_id}")
def compare_drivers(driver1_id: int, driver2_id: int):
    return get_head_to_head(driver1_id, driver2_id)
