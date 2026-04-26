/**
 * F1 Oracle — API Service Layer
 * All HTTP calls go through here. Never import axios directly in components.
 */
import axios from "axios";

const BASE = "http://localhost:8000/api";

const http = axios.create({
  baseURL: BASE,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

// ── ML Engine ──────────────────────────────────────────────────────────────────
export const trainModel  = ()           => http.post("/ml/train").then(r => r.data);
export const loadModel   = ()           => http.post("/ml/load").then(r => r.data);
export const globalStats = ()           => http.get("/ml/stats").then(r => r.data);

// ── Drivers ───────────────────────────────────────────────────────────────────
export const getDrivers        = ()          => http.get("/drivers").then(r => r.data);
export const getDriverProfile  = (id)        => http.get(`/drivers/${id}/profile`).then(r => r.data);
export const compareDrivers    = (id1, id2)  => http.get(`/drivers/compare/${id1}/${id2}`).then(r => r.data);

// ── Seasons ───────────────────────────────────────────────────────────────────
export const getSeasons        = ()          => http.get("/seasons").then(r => r.data);
export const getSeasonSummary  = (year)      => http.get(`/seasons/${year}`).then(r => r.data);
export const getSeasonGridData = (year)      => http.get(`/seasons/${year}/grid-data`).then(r => r.data);
export const simulateSeason    = (year, s)   => http.post(`/seasons/${year}/simulate`, s).then(r => r.data);

// ── Circuits ──────────────────────────────────────────────────────────────────
export const getCircuits       = ()          => http.get("/circuits").then(r => r.data);
export const getCircuitStats   = (id)        => http.get(`/circuits/${id}`).then(r => r.data);

// ── Prediction ────────────────────────────────────────────────────────────────
export const predictRace = (entries) =>
  http.post("/predict/race", { entries }).then(r => r.data);
