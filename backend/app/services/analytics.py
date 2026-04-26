"""
F1 Oracle — Analytics Service
Business logic for all data-driven features.
Routes call these functions; they never touch DataFrames directly.
"""

import math
import pandas as pd
import numpy as np
from app.services.data_loader import (
    load_full_results, load_drivers, load_constructors,
    load_races, load_circuits, load_driver_standings,
    load_constructor_standings, load_pit_stops,
)


def _clean(obj):
    """Recursively replace NaN/Inf with None so FastAPI can serialize to JSON."""
    if isinstance(obj, list):
        return [_clean(i) for i in obj]
    if isinstance(obj, dict):
        return {k: _clean(v) for k, v in obj.items()}
    if isinstance(obj, float) and (math.isnan(obj) or math.isinf(obj)):
        return None
    return obj


def _df_to_records(df: pd.DataFrame) -> list:
    """Convert DataFrame to JSON-safe list of dicts."""
    return _clean(df.where(pd.notnull(df), other=None).to_dict("records"))


# ── Driver Analytics ───────────────────────────────────────────────────────────

def get_driver_profile(driver_id: int) -> dict:
    """Full career profile for a driver."""
    results = load_full_results()
    drivers = load_drivers()

    driver_info = drivers[drivers["driverId"] == driver_id]
    if driver_info.empty:
        return {"error": "Driver not found"}

    info = driver_info.iloc[0]
    dr = results[results["driverId"] == driver_id]

    if dr.empty:
        return {"error": "No results for driver"}

    total_races   = len(dr)
    wins          = int((dr["positionOrder"] == 1).sum())
    podiums       = int((dr["positionOrder"] <= 3).sum())
    points_finishes = int((dr["points"] > 0).sum())
    total_points  = float(dr["points"].sum())
    dnfs          = int((dr["finishStatus"] != "Finished").sum())
    avg_finish    = round(float(dr["positionOrder"].mean()), 2)
    best_finish   = int(dr["positionOrder"].min())

    # Season-by-season points
    season_pts = (
        dr.groupby("year")["points"]
        .sum()
        .reset_index()
        .rename(columns={"points": "totalPoints"})
        .sort_values("year")
    )

    # Team history
    teams = dr.groupby(["year", "team"]).size().reset_index(name="races")

    # Wins by circuit
    circuit_wins = (
        dr[dr["positionOrder"] == 1]
        .groupby(["circuitName", "country"])
        .size()
        .reset_index(name="wins")
        .sort_values("wins", ascending=False)
    )

    # Radar chart stats (normalized 0-100)
    max_wins_ever = 100  # Schumacher / Hamilton ~100
    radar = {
        "pace":         min(100, round((20 - avg_finish) / 19 * 100)),
        "consistency":  min(100, round(points_finishes / max(1, total_races) * 100)),
        "racecraft":    min(100, round(podiums / max(1, total_races) * 100 * 3)),
        "experience":   min(100, round(np.log1p(total_races) / np.log1p(350) * 100)),
        "winning":      min(100, round(wins / max_wins_ever * 100)),
    }

    return _clean({
        "driverId":    driver_id,
        "fullName":    str(info["fullName"]),
        "nationality": str(info["nationality"]),
        "code":        str(info.get("code", "N/A")),
        "dob":         str(info.get("dob", "N/A")),
        "career": {
            "totalRaces":     total_races,
            "wins":           wins,
            "podiums":        podiums,
            "totalPoints":    round(total_points, 1),
            "avgFinish":      avg_finish,
            "bestFinish":     best_finish,
            "dnfs":           dnfs,
            "winRate":        round(wins / max(1, total_races) * 100, 1),
            "podiumRate":     round(podiums / max(1, total_races) * 100, 1),
        },
        "radarStats":    radar,
        "seasonPoints":  _df_to_records(season_pts),
        "teamHistory":   _df_to_records(teams),
        "circuitWins":   _df_to_records(circuit_wins.head(10)),
    })


def get_head_to_head(driver1_id: int, driver2_id: int) -> dict:
    """Direct comparison between two drivers across shared seasons."""
    results = load_full_results()
    drivers = load_drivers()

    def get_info(did):
        row = drivers[drivers["driverId"] == did]
        return row.iloc[0] if not row.empty else None

    d1_info = get_info(driver1_id)
    d2_info = get_info(driver2_id)

    if d1_info is None or d2_info is None:
        return {"error": "One or both drivers not found"}

    d1 = results[results["driverId"] == driver1_id]
    d2 = results[results["driverId"] == driver2_id]

    # Shared races (same raceId)
    shared_races = set(d1["raceId"]) & set(d2["raceId"])

    if not shared_races:
        # No shared races — compare career stats only
        return _era_comparison(driver1_id, driver2_id, d1, d2, d1_info, d2_info)

    d1_shared = d1[d1["raceId"].isin(shared_races)]
    d2_shared = d2[d2["raceId"].isin(shared_races)]

    # Merge on raceId for direct comparison
    comp = d1_shared[["raceId", "positionOrder", "points", "year"]].merge(
        d2_shared[["raceId", "positionOrder", "points"]],
        on="raceId", suffixes=("_d1", "_d2")
    )

    d1_beats_d2 = int((comp["positionOrder_d1"] < comp["positionOrder_d2"]).sum())
    d2_beats_d1 = int((comp["positionOrder_d1"] > comp["positionOrder_d2"]).sum())

    # Season breakdown
    season_comp = (
        comp.groupby("year")
        .agg(
            d1_wins=("positionOrder_d1", lambda x: (x == 1).sum()),
            d2_wins=("positionOrder_d2", lambda x: (x == 1).sum()),
            d1_avg=("positionOrder_d1", "mean"),
            d2_avg=("positionOrder_d2", "mean"),
            d1_points=("points_d1", "sum"),
            d2_points=("points_d2", "sum"),
        )
        .reset_index()
    )

    def driver_summary(d, info):
        return {
            "driverId":    int(info["driverId"]),
            "fullName":    str(info["fullName"]),
            "nationality": str(info["nationality"]),
            "wins":        int((d["positionOrder"] == 1).sum()),
            "podiums":     int((d["positionOrder"] <= 3).sum()),
            "totalPoints": round(float(d["points"].sum()), 1),
            "avgFinish":   round(float(d["positionOrder"].mean()), 2),
        }

    return _clean({
        "driver1":         driver_summary(d1, d1_info),
        "driver2":         driver_summary(d2, d2_info),
        "sharedRaces":     len(shared_races),
        "d1BeatsD2":       d1_beats_d2,
        "d2BeatsD1":       d2_beats_d1,
        "seasonBreakdown": _df_to_records(season_comp),
    })


def _era_comparison(d1_id, d2_id, d1, d2, d1_info, d2_info) -> dict:
    """Normalized comparison when drivers raced in different eras."""
    def normalize(d):
        total = len(d)
        return {
            "wins":        int((d["positionOrder"] == 1).sum()),
            "podiums":     int((d["positionOrder"] <= 3).sum()),
            "winRate":     round((d["positionOrder"] == 1).mean() * 100, 2),
            "podiumRate":  round((d["positionOrder"] <= 3).mean() * 100, 2),
            "avgFinish":   round(float(d["positionOrder"].mean()), 2),
            "totalRaces":  total,
            "totalPoints": round(float(d["points"].sum()), 1),
        }

    return {
        "driver1":      {**normalize(d1), "driverId": d1_id, "fullName": str(d1_info["fullName"])},
        "driver2":      {**normalize(d2), "driverId": d2_id, "fullName": str(d2_info["fullName"])},
        "sharedRaces":  0,
        "eraComparison": True,
    }


# ── Season & Championship Analytics ───────────────────────────────────────────

def get_season_summary(year: int) -> dict:
    """Full season breakdown: standings, race winners, team battle."""
    results  = load_full_results()
    races    = load_races()
    standings = load_driver_standings()
    con_standings = load_constructor_standings()
    drivers  = load_drivers()
    constructors = load_constructors()

    season_races = races[races["year"] == year]
    if season_races.empty:
        return {"error": f"No data for season {year}"}

    season_results = results[results["year"] == year]

    # Race winners
    winners = (
        season_results[season_results["positionOrder"] == 1]
        [["round", "raceName", "fullName", "team", "date", "circuitName", "country"]]
        .sort_values("round")
    )

    # Final driver standings (last race of the season)
    last_race_id = season_races.sort_values("round")["raceId"].iloc[-1]
    final_standings = standings[standings["raceId"] == last_race_id].copy()
    final_standings = final_standings.merge(
        drivers[["driverId", "fullName", "nationality"]], on="driverId", how="left"
    ).sort_values("position")

    # Constructor standings
    final_con = con_standings[con_standings["raceId"] == last_race_id].copy()
    final_con = final_con.merge(
        constructors[["constructorId", "name"]], on="constructorId", how="left"
    ).sort_values("position")

    # Points progression over season
    pts_progress = (
        standings[standings["raceId"].isin(season_races["raceId"])]
        .merge(drivers[["driverId", "fullName"]], on="driverId", how="left")
        .merge(season_races[["raceId", "round", "name"]], on="raceId", how="left")
        .sort_values("round")
    )

    # Top 5 drivers for progression chart
    top5_ids = final_standings.head(5)["driverId"].tolist()
    progression = pts_progress[pts_progress["driverId"].isin(top5_ids)]

    return _clean({
        "year":           year,
        "totalRaces":     len(season_races),
        "champion":       final_standings.iloc[0]["fullName"] if not final_standings.empty else "N/A",
        "raceWinners":    _df_to_records(winners),
        "driverStandings": _df_to_records(final_standings[["driverId", "position", "fullName", "nationality", "points", "wins"]]),
        "constructorStandings": _df_to_records(final_con[["position", "name", "points", "wins"]]),
        "pointsProgression": _df_to_records(progression[["round", "name", "fullName", "points"]]),
    })


def simulate_championship(year: int, scenario: dict) -> dict:
    """
    'What if' scenario simulator.
    scenario = {"driverId": X, "adjustPoints": +/- N, "fromRound": R}
    Returns revised final standings.
    """
    races     = load_races()
    standings = load_driver_standings()
    drivers   = load_drivers()

    season_races = races[races["year"] == year].sort_values("round")
    last_race_id = season_races["raceId"].iloc[-1]

    final = standings[standings["raceId"] == last_race_id].copy()
    final = final.merge(drivers[["driverId", "fullName"]], on="driverId", how="left")

    # Apply scenario
    target_id = scenario.get("driverId")
    adjust    = float(scenario.get("adjustPoints", 0))
    if target_id is not None and adjust != 0:
        mask = final["driverId"] == int(target_id)
        final.loc[mask, "points"] = final.loc[mask, "points"] + adjust

    # Re-sort
    final = final.sort_values("points", ascending=False).reset_index(drop=True)
    final["simulatedPosition"] = range(1, len(final) + 1)

    return _clean({
        "year":    year,
        "scenario": scenario,
        "revisedStandings": _df_to_records(final[["simulatedPosition", "fullName", "points"]]),
    })


# ── Circuit Analytics ──────────────────────────────────────────────────────────

def get_circuit_stats(circuit_id: int) -> dict:
    """Historical stats for a specific circuit."""
    results  = load_full_results()
    circuits = load_circuits()

    circuit_info = circuits[circuits["circuitId"] == circuit_id]
    if circuit_info.empty:
        return {"error": "Circuit not found"}

    info = circuit_info.iloc[0]
    cr = results[results["circuitId"] == circuit_id]

    # Most successful drivers at this track
    top_drivers = (
        cr[cr["positionOrder"] == 1]
        .groupby(["driverId", "fullName"])
        .size()
        .reset_index(name="wins")
        .sort_values("wins", ascending=False)
        .head(10)
    )

    # Most successful constructors
    top_teams = (
        cr[cr["positionOrder"] == 1]
        .groupby("team")
        .size()
        .reset_index(name="wins")
        .sort_values("wins", ascending=False)
        .head(5)
    )

    # Pole-to-win conversion rate
    pole_races = cr[cr["grid"] == 1]
    pole_wins = int((pole_races["positionOrder"] == 1).sum())
    pole_conv = round(pole_wins / max(1, len(pole_races)) * 100, 1)

    # Yearly winners
    yearly = (
        cr[cr["positionOrder"] == 1]
        [["year", "fullName", "team"]]
        .sort_values("year", ascending=False)
        .head(20)
    )

    return _clean({
        "circuitId":    circuit_id,
        "name":         str(info["name"]),
        "country":      str(info["country"]),
        "location":     str(info["location"]),
        "lat":          float(info["lat"]) if pd.notna(info["lat"]) else None,
        "lng":          float(info["lng"]) if pd.notna(info["lng"]) else None,
        "totalRaces":   len(cr["raceId"].unique()),
        "poleConversionRate": pole_conv,
        "topDrivers":   _df_to_records(top_drivers),
        "topTeams":     _df_to_records(top_teams),
        "yearlyWinners": _df_to_records(yearly),
    })


# ── Pit Stop Analytics ─────────────────────────────────────────────────────────

def get_pitstop_analysis(race_id: int) -> dict:
    """Pit stop strategy breakdown for a specific race."""
    pit_stops = load_pit_stops()

    race_pits = pit_stops[pit_stops["raceId"] == race_id]

    if race_pits.empty:
        return {"error": "No pit stop data for this race"}

    # Merge driver names
    drivers = load_drivers()[["driverId", "fullName", "code"]]
    race_pits = race_pits.merge(drivers, on="driverId", how="left")

    # Average stop duration
    avg_duration = round(float(race_pits["duration"].mean()), 3)
    fastest_stop = race_pits.loc[race_pits["duration"].idxmin()]

    # Stops per driver
    stops_summary = (
        race_pits.groupby(["driverId", "fullName"])
        .agg(
            num_stops=("stop", "max"),
            total_pit_time=("duration", "sum"),
            avg_stop_duration=("duration", "mean"),
        )
        .reset_index()
        .sort_values("num_stops")
    )

    return {
        "raceId":         race_id,
        "avgStopDuration": avg_duration,
        "fastestStop": {
            "driver":   str(fastest_stop["fullName"]),
            "duration": float(fastest_stop["duration"]),
            "lap":      int(fastest_stop["lap"]),
        },
        "driverStrategies": stops_summary.to_dict("records"),
        "allStops": race_pits[["fullName", "stop", "lap", "duration"]].to_dict("records"),
    }


# ── Season Grid Data (for Predict page) ───────────────────────────────────────

def get_season_grid_data(year: int) -> dict:
    """
    Returns circuits, drivers, and constructors that actually raced in a given year.
    Used to populate the Predict page dropdowns dynamically.
    """
    results      = load_full_results()
    races        = load_races()
    constructors = load_constructors()

    season_races   = races[races["year"] == year]
    if season_races.empty:
        return {"error": f"No data for {year}"}

    season_results = results[results["year"] == year]

    # Circuits that appeared this season (with race names)
    circuits = (
        season_races[["circuitId", "circuitName" if "circuitName" in season_races.columns else "name"]]
        .drop_duplicates()
        if False else
        season_results[["circuitId", "circuitName", "country"]]
        .drop_duplicates()
        .sort_values("circuitName")
    )

    # Drivers who raced this season, with their most-used team
    driver_teams = (
        season_results.groupby(["driverId", "fullName", "constructorId", "team"])
        .size()
        .reset_index(name="races")
        .sort_values("races", ascending=False)
        .drop_duplicates(subset=["driverId"])   # keep most-raced team per driver
        .sort_values("fullName")
    )

    # Constructors that raced this season
    season_constructors = (
        season_results[["constructorId", "team"]]
        .drop_duplicates()
        .sort_values("team")
        .merge(constructors[["constructorId"]], on="constructorId", how="inner")
    )

    return _clean({
        "year":         year,
        "circuits":     _df_to_records(circuits[["circuitId", "circuitName", "country"]]),
        "drivers":      _df_to_records(driver_teams[["driverId", "fullName", "constructorId", "team"]]),
        "constructors": _df_to_records(season_constructors[["constructorId", "team"]]),
    })


# ── Global Stats ───────────────────────────────────────────────────────────────

def get_all_time_stats() -> dict:
    """Top-level stats shown on the home/dashboard page."""
    results = load_full_results()
    races   = load_races()

    total_races   = len(races)
    total_drivers = results["driverId"].nunique()
    total_seasons = races["year"].nunique()

    # All-time win leaders
    win_leaders = (
        results[results["positionOrder"] == 1]
        .groupby(["driverId", "fullName"])
        .size()
        .reset_index(name="wins")
        .sort_values("wins", ascending=False)
        .head(10)
    )

    # All-time constructor wins
    team_wins = (
        results[results["positionOrder"] == 1]
        .groupby("team")
        .size()
        .reset_index(name="wins")
        .sort_values("wins", ascending=False)
        .head(10)
    )

    return _clean({
        "totalRaces":   int(total_races),
        "totalDrivers": int(total_drivers),
        "totalSeasons": int(total_seasons),
        "winLeaders":   _df_to_records(win_leaders),
        "teamWins":     _df_to_records(team_wins),
        "seasonsRange": [int(races["year"].min()), int(races["year"].max())],
    })
