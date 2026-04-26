"""
F1 Oracle — FastAPI Application Entry Point
The Composition Root: wires all routers, middleware, and startup logic.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import drivers, seasons, predict, circuits, ml
from app.ml.predictor import load_model

app = FastAPI(
    title="F1 Oracle API",
    description="AI-powered Formula 1 race prediction and analytics engine",
    version="1.0.0",
)

# ── CORS — allow React frontend on localhost:5173 ──────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Register all route groups ──────────────────────────────────────────────────
app.include_router(drivers.router,  prefix="/api")
app.include_router(seasons.router,  prefix="/api")
app.include_router(predict.router,  prefix="/api")
app.include_router(circuits.router, prefix="/api")
app.include_router(ml.router,       prefix="/api")


# ── Startup: attempt to load cached ML model ──────────────────────────────────
@app.on_event("startup")
async def startup_event():
    loaded = load_model()
    if loaded:
        print("[OK] ML model loaded from cache.")
    else:
        print("[INFO] No cached model found. POST /api/ml/train to train.")


@app.get("/")
def root():
    return {
        "app": "F1 Oracle",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "running",
    }


@app.get("/health")
def health():
    return {"status": "ok"}
