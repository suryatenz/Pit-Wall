"""
F1 Oracle — Data Loader Service
Reads and cleans the Kaggle F1 CSV dataset into analysis-ready DataFrames.
All other services import from here — Single Source of Truth.
"""

import os
import pandas as pd
import numpy as np
from functools import lru_cache

DATA_DIR = os.path.join(os.path.dirname(__file__), "../../data")


def _read(filename: str) -> pd.DataFrame:
    """Read a CSV and replace Ergast null marker '\\N' with NaN."""
    path = os.path.join(DATA_DIR, filename)
    return pd.read_csv(path, na_values=["\\N", "N"])


# ── Raw table loaders ──────────────────────────────────────────────────────────

@lru_cache(maxsize=1)
def load_drivers() -> pd.DataFrame:
    df = _read("drivers.csv")
    df["fullName"] = df["forename"] + " " + df["surname"]
    return df


@lru_cache(maxsize=1)
def load_constructors() -> pd.DataFrame:
    return _read("constructors.csv")


@lru_cache(maxsize=1)
def load_circuits() -> pd.DataFrame:
    return _read("circuits.csv")


@lru_cache(maxsize=1)
def load_races() -> pd.DataFrame:
    df = _read("races.csv")
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    return df


@lru_cache(maxsize=1)
def load_results() -> pd.DataFrame:
    df = _read("results.csv")
    numeric_cols = ["grid", "positionOrder", "points", "laps",
                    "milliseconds", "fastestLap", "fastestLapSpeed", "rank"]
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
    return df


@lru_cache(maxsize=1)
def load_driver_standings() -> pd.DataFrame:
    df = _read("driver_standings.csv")
    df["points"] = pd.to_numeric(df["points"], errors="coerce")
    df["wins"]   = pd.to_numeric(df["wins"],   errors="coerce")
    return df


@lru_cache(maxsize=1)
def load_constructor_standings() -> pd.DataFrame:
    df = _read("constructor_standings.csv")
    df["points"] = pd.to_numeric(df["points"], errors="coerce")
    return df


@lru_cache(maxsize=1)
def load_qualifying() -> pd.DataFrame:
    return _read("qualifying.csv")


@lru_cache(maxsize=1)
def load_pit_stops() -> pd.DataFrame:
    df = _read("pit_stops.csv")
    df["milliseconds"] = pd.to_numeric(df["milliseconds"], errors="coerce")
    df["duration"]     = pd.to_numeric(df["duration"],     errors="coerce")
    return df


@lru_cache(maxsize=1)
def load_lap_times() -> pd.DataFrame:
    df = _read("lap_times.csv")
    df["milliseconds"] = pd.to_numeric(df["milliseconds"], errors="coerce")
    return df


@lru_cache(maxsize=1)
def load_status() -> pd.DataFrame:
    return _read("status.csv")


# ── Enriched / Joined DataFrames ───────────────────────────────────────────────

@lru_cache(maxsize=1)
def load_full_results() -> pd.DataFrame:
    """
    Master results table — results joined with driver names,
    team names, race names, circuit info, and finish status.
    This is the foundation for almost every feature.
    """
    results      = load_results()
    drivers      = load_drivers()[["driverId", "fullName", "nationality", "dob", "code"]]
    constructors = load_constructors()[["constructorId", "name"]].rename(columns={"name": "team"})
    races        = load_races()[["raceId", "year", "round", "circuitId", "name", "date"]] \
                       .rename(columns={"name": "raceName"})
    circuits     = load_circuits()[["circuitId", "name", "country", "location", "lat", "lng"]] \
                       .rename(columns={"name": "circuitName"})
    status       = load_status().rename(columns={"status": "finishStatus"})

    df = (
        results
        .merge(drivers,      on="driverId",      how="left")
        .merge(constructors, on="constructorId", how="left")
        .merge(races,        on="raceId",        how="left")
        .merge(circuits,     on="circuitId",     how="left")
        .merge(status,       on="statusId",      how="left")
    )
    return df


@lru_cache(maxsize=1)
def load_season_standings(year: int = None) -> pd.DataFrame:
    """Championship standings enriched with driver names."""
    standings = load_driver_standings()
    drivers   = load_drivers()[["driverId", "fullName", "nationality"]]
    races     = load_races()[["raceId", "year", "round"]]

    df = standings.merge(drivers, on="driverId", how="left") \
                  .merge(races,   on="raceId",   how="left")
    if year:
        df = df[df["year"] == year]
    return df


def get_available_seasons() -> list:
    races = load_races()
    return sorted(races["year"].dropna().unique().astype(int).tolist())


def get_available_drivers() -> list:
    drivers = load_drivers()
    df = drivers[["driverId", "fullName", "nationality", "code"]] \
             .sort_values("fullName") \
             .fillna("") \
             .where(lambda x: x.notna(), other=None)
    return df.to_dict("records")


def get_available_circuits() -> list:
    circuits = load_circuits()
    df = circuits[["circuitId", "name", "country", "location", "lat", "lng"]].copy()
    df["lat"] = df["lat"].where(df["lat"].notna(), other=None)
    df["lng"] = df["lng"].where(df["lng"].notna(), other=None)
    df = df.fillna("")
    return df.to_dict("records")
