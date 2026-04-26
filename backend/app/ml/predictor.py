"""
F1 Oracle — ML Prediction Engine
Random Forest model that predicts race finishing positions
based on historical F1 data patterns.
"""

import os
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import warnings
warnings.filterwarnings("ignore")

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../../data/f1_model.joblib")
ENCODERS_PATH = os.path.join(os.path.dirname(__file__), "../../data/f1_encoders.joblib")

_model = None
_encoders = None
_feature_stats = None


def _build_feature_stats(full_results: pd.DataFrame) -> dict:
    """
    Pre-compute aggregated stats used as ML features.
    These capture domain knowledge: "how good is this driver at this circuit?"
    """
    # Driver stats per circuit (historical avg finishing position)
    driver_circuit_stats = (
        full_results[full_results["positionOrder"] <= 20]
        .groupby(["driverId", "circuitId"])
        .agg(
            avg_finish=("positionOrder", "mean"),
            best_finish=("positionOrder", "min"),
            races_at_circuit=("raceId", "count"),
            wins_at_circuit=("positionOrder", lambda x: (x == 1).sum()),
        )
        .reset_index()
    )

    # Driver overall career stats
    driver_overall = (
        full_results
        .groupby("driverId")
        .agg(
            career_avg_finish=("positionOrder", "mean"),
            career_wins=("positionOrder", lambda x: (x == 1).sum()),
            career_podiums=("positionOrder", lambda x: (x <= 3).sum()),
            total_career_races=("raceId", "count"),
        )
        .reset_index()
    )

    # Constructor (team) strength — avg finishing position
    constructor_stats = (
        full_results
        .groupby("constructorId")
        .agg(
            team_avg_finish=("positionOrder", "mean"),
            team_wins=("positionOrder", lambda x: (x == 1).sum()),
        )
        .reset_index()
    )

    # Grid-to-finish correlation per circuit
    grid_finish_by_circuit = (
        full_results[full_results["grid"].notna()]
        .groupby("circuitId")
        .apply(lambda g: g[["grid", "positionOrder"]].corr().iloc[0, 1])
        .reset_index()
        .rename(columns={0: "grid_finish_corr"})
    )

    return {
        "driver_circuit": driver_circuit_stats,
        "driver_overall": driver_overall,
        "constructor": constructor_stats,
        "grid_corr": grid_finish_by_circuit,
    }


def _build_training_data(full_results: pd.DataFrame, stats: dict) -> pd.DataFrame:
    """
    Build feature matrix X and target y from historical results.
    Each row = one driver's result in one race.
    """
    # Only use races from 2000+ (modern era) for relevance
    modern = full_results[
        (full_results["year"] >= 2000) &
        (full_results["positionOrder"].notna()) &
        (full_results["grid"].notna()) &
        (full_results["grid"] > 0)
    ].copy()

    # Merge in all stats
    modern = modern.merge(stats["driver_circuit"], on=["driverId", "circuitId"], how="left")
    modern = modern.merge(stats["driver_overall"], on="driverId", how="left")
    modern = modern.merge(stats["constructor"],    on="constructorId", how="left")
    modern = modern.merge(stats["grid_corr"],      on="circuitId", how="left")

    # Fill missing stats with neutral values
    modern["avg_finish"]        = modern["avg_finish"].fillna(10)
    modern["best_finish"]       = modern["best_finish"].fillna(15)
    modern["races_at_circuit"]  = modern["races_at_circuit"].fillna(0)
    modern["wins_at_circuit"]   = modern["wins_at_circuit"].fillna(0)
    modern["career_avg_finish"] = modern["career_avg_finish"].fillna(12)
    modern["career_wins"]       = modern["career_wins"].fillna(0)
    modern["team_avg_finish"]   = modern["team_avg_finish"].fillna(10)
    modern["grid_finish_corr"]  = modern["grid_finish_corr"].fillna(0.7)

    # Feature: season year normalized
    modern["year_norm"] = (modern["year"] - 2000) / 24

    # Feature: grid position normalized
    modern["grid_norm"] = modern["grid"] / 20.0

    # Feature: driver experience
    modern["experience_norm"] = np.log1p(modern["total_career_races"].fillna(0)) / 6

    # Clip target to 1-20
    modern["target"] = modern["positionOrder"].clip(1, 20).astype(int)

    feature_cols = [
        "grid_norm",
        "avg_finish",
        "best_finish",
        "races_at_circuit",
        "wins_at_circuit",
        "career_avg_finish",
        "career_wins",
        "career_podiums",
        "team_avg_finish",
        "team_wins",
        "grid_finish_corr",
        "year_norm",
        "experience_norm",
    ]

    return modern[feature_cols + ["target"]].dropna()


def train_model(full_results: pd.DataFrame):
    """Train and cache the Random Forest model."""
    global _model, _encoders, _feature_stats

    print("[1/3] Building feature stats...")
    stats = _build_feature_stats(full_results)
    _feature_stats = stats

    print("[2/3] Building training dataset...")
    data = _build_training_data(full_results, stats)

    feature_cols = [c for c in data.columns if c != "target"]
    X = data[feature_cols].values
    y = data["target"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    print(f"[3/3] Training on {len(X_train):,} race entries...")
    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        min_samples_leaf=5,
        n_jobs=-1,
        random_state=42,
    )
    model.fit(X_train, y_train)

    mae = mean_absolute_error(y_test, model.predict(X_test))
    print(f"[DONE] Model trained. MAE = {mae:.2f} positions")

    # Save model and stats to disk
    joblib.dump(model, MODEL_PATH)
    joblib.dump({"stats": stats, "feature_cols": feature_cols}, ENCODERS_PATH)

    _model = model
    return {"mae": round(mae, 2), "training_samples": len(X_train)}


def load_model():
    """Load cached model from disk if it exists."""
    global _model, _encoders, _feature_stats
    if os.path.exists(MODEL_PATH) and os.path.exists(ENCODERS_PATH):
        _model = joblib.load(MODEL_PATH)
        saved = joblib.load(ENCODERS_PATH)
        _feature_stats = saved["stats"]
        return True
    return False


def predict_race(
    race_entry_list: list,
    full_results: pd.DataFrame,
) -> list:
    """
    Predict finishing order for a list of drivers in a given race.

    race_entry_list: [
        {"driverId": 1, "constructorId": 6, "circuitId": 9, "grid": 1, "year": 2023},
        ...
    ]
    Returns list sorted by predicted finishing position.
    """
    global _model, _feature_stats

    if _model is None:
        raise RuntimeError("Model not trained. Call train_model() first.")

    stats = _feature_stats
    rows = []

    for entry in race_entry_list:
        did  = entry["driverId"]
        cid  = entry["constructorId"]
        circ = entry["circuitId"]
        grid = entry["grid"]
        year = entry["year"]

        # Look up stats
        dc = stats["driver_circuit"]
        dc_row = dc[(dc["driverId"] == did) & (dc["circuitId"] == circ)]
        avg_finish       = dc_row["avg_finish"].values[0]       if len(dc_row) else 10.0
        best_finish      = dc_row["best_finish"].values[0]      if len(dc_row) else 15.0
        races_at_circuit = dc_row["races_at_circuit"].values[0] if len(dc_row) else 0
        wins_at_circuit  = dc_row["wins_at_circuit"].values[0]  if len(dc_row) else 0

        do = stats["driver_overall"]
        do_row = do[do["driverId"] == did]
        career_avg_finish    = do_row["career_avg_finish"].values[0]    if len(do_row) else 12.0
        career_wins          = do_row["career_wins"].values[0]          if len(do_row) else 0
        career_podiums       = do_row["career_podiums"].values[0]       if len(do_row) else 0
        total_career_races   = do_row["total_career_races"].values[0]   if len(do_row) else 0

        cs = stats["constructor"]
        cs_row = cs[cs["constructorId"] == cid]
        team_avg_finish = cs_row["team_avg_finish"].values[0] if len(cs_row) else 10.0
        team_wins       = cs_row["team_wins"].values[0]       if len(cs_row) else 0

        gc = stats["grid_corr"]
        gc_row = gc[gc["circuitId"] == circ]
        grid_finish_corr = gc_row["grid_finish_corr"].values[0] if len(gc_row) else 0.7

        features = [
            grid / 20.0,
            avg_finish,
            best_finish,
            races_at_circuit,
            wins_at_circuit,
            career_avg_finish,
            career_wins,
            career_podiums,
            team_avg_finish,
            team_wins,
            grid_finish_corr,
            (year - 2000) / 24,
            np.log1p(total_career_races) / 6,
        ]
        rows.append(features)

    X = np.array(rows)
    predicted_positions = _model.predict(X)
    proba = _model.predict_proba(X)

    # Build sorted result
    results = []
    for i, entry in enumerate(race_entry_list):
        pos = int(predicted_positions[i])
        # Confidence: probability of predicted class
        class_idx = list(_model.classes_).index(pos) if pos in _model.classes_ else 0
        confidence = float(proba[i][class_idx]) * 100

        results.append({
            **entry,
            "predicted_position": pos,
            "confidence": round(confidence, 1),
        })

    # Sort by predicted position
    results.sort(key=lambda x: x["predicted_position"])

    # Ensure no duplicate positions (resolve ties by confidence)
    seen_positions = {}
    final = []
    for r in results:
        p = r["predicted_position"]
        if p not in seen_positions:
            seen_positions[p] = True
            final.append(r)
        else:
            # Find next free position
            next_pos = p + 1
            while next_pos in seen_positions:
                next_pos += 1
            seen_positions[next_pos] = True
            r["predicted_position"] = next_pos
            final.append(r)

    final.sort(key=lambda x: x["predicted_position"])
    return final
