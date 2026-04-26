from fastapi import APIRouter
from app.ml.predictor import train_model, load_model
from app.services.data_loader import load_full_results
from app.services.analytics import get_all_time_stats

router = APIRouter(prefix="/ml", tags=["ML Engine"])


@router.post("/train")
def train():
    """Train the prediction model on the full dataset."""
    result = train_model(load_full_results())
    return {"status": "trained", **result}


@router.post("/load")
def load():
    """Load a previously trained model from disk."""
    success = load_model()
    return {"status": "loaded" if success else "no_model_found"}


@router.get("/stats")
def global_stats():
    """All-time F1 stats for the home dashboard."""
    return get_all_time_stats()
