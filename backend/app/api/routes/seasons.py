from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.analytics import get_season_summary, simulate_championship, get_season_grid_data
from app.services.data_loader import get_available_seasons

router = APIRouter(prefix="/seasons", tags=["Seasons"])


class SimulationScenario(BaseModel):
    driverId: int
    adjustPoints: float
    fromRound: int = 1


@router.get("/")
def list_seasons():
    return {"seasons": get_available_seasons()}


@router.get("/{year}")
def season_summary(year: int):
    result = get_season_summary(year)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/{year}/simulate")
def simulate_season(year: int, scenario: SimulationScenario):
    return simulate_championship(year, scenario.model_dump())


@router.get("/{year}/grid-data")
def season_grid_data(year: int):
    """Return circuits, drivers, and constructors that raced in a given year."""
    result = get_season_grid_data(year)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result
