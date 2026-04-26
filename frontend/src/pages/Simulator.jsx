import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { getSeasons, getSeasonSummary, simulateSeason } from "../api/f1api";
import GlassCard from "../components/ui/GlassCard";
import SectionHeader from "../components/ui/SectionHeader";
import Loader from "../components/ui/Loader";
import { Sliders, Play, RotateCcw, TrendingUp, TrendingDown } from "lucide-react";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-4 py-3 text-sm">
      <p className="text-white font-bold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {Math.round(p.value)} pts</p>
      ))}
    </div>
  );
};

export default function Simulator() {
  const [seasons,   setSeasons]   = useState([]);
  const [year,      setYear]      = useState(2023);
  const [summary,   setSummary]   = useState(null);
  const [scenario,  setScenario]  = useState({ driverId: "", adjustPoints: 0 });
  const [simResult, setSimResult] = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [simLoading,setSimLoading]= useState(false);
  const [fetching,  setFetching]  = useState(true);

  useEffect(() => {
    getSeasons().then(d => setSeasons(d.seasons?.sort((a, b) => b - a) || []))
      .finally(() => setFetching(false));
  }, []);

  const loadSeason = async (y) => {
    setLoading(true);
    setSummary(null);
    setSimResult(null);
    try {
      const s = await getSeasonSummary(Number(y));
      setSummary(s);
      if (s.driverStandings?.[0]) {
        setScenario(sc => ({ ...sc, driverId: s.driverStandings[0].fullName }));
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { if (!fetching) loadSeason(year); }, [fetching]);

  const handleSimulate = async () => {
    if (!summary || !scenario.driverId) return;
    const driver = summary.driverStandings.find(d => d.fullName === scenario.driverId);
    if (!driver) return;
    setSimLoading(true);
    try {
      const res = await simulateSeason(year, {
        driverId: driver.driverId ?? 0,
        adjustPoints: Number(scenario.adjustPoints),
        fromRound: 1,
      });
      setSimResult(res);
    } finally { setSimLoading(false); }
  };

  const reset = () => setSimResult(null);

  const compareData = simResult && summary
    ? summary.driverStandings.slice(0, 8).map(d => {
        const sim = simResult.revisedStandings.find(r => r.fullName === d.fullName);
        return {
          name: d.fullName.split(" ").pop(),
          actual: Math.round(d.points),
          simulated: Math.round(sim?.points ?? d.points),
        };
      })
    : [];

  if (fetching) return <div className="min-h-screen flex items-center justify-center"><Loader /></div>;

  return (
    <div className="page-enter min-h-screen px-6 py-24 max-w-5xl mx-auto">
      <SectionHeader
        eyebrow="What-If Engine"
        title="Championship Simulator"
        subtitle="Adjust points and simulate alternate championship outcomes"
      />

      {/* Controls */}
      <GlassCard className="p-6 mb-8">
        <div className="flex items-center gap-2 mb-5">
          <Sliders size={14} className="text-f1red" />
          <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Simulation Controls</h3>
        </div>
        <div className="grid md:grid-cols-3 gap-4 mb-5">
          {/* Year */}
          <div>
            <label className="text-xs text-f1text-muted uppercase tracking-wider block mb-2">Season</label>
            <select
              className="w-full bg-transparent border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-f1red"
              value={year}
              onChange={e => { setYear(e.target.value); loadSeason(e.target.value); }}
            >
              {seasons.map(s => (
                <option key={s} value={s} style={{ background: "#0d0d1a" }}>{s}</option>
              ))}
            </select>
          </div>
          {/* Driver */}
          <div>
            <label className="text-xs text-f1text-muted uppercase tracking-wider block mb-2">Driver to Adjust</label>
            <select
              className="w-full bg-transparent border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-f1red"
              value={scenario.driverId}
              onChange={e => setScenario(s => ({ ...s, driverId: e.target.value }))}
              disabled={!summary}
            >
              {summary?.driverStandings.map(d => (
                <option key={d.fullName} value={d.fullName} style={{ background: "#0d0d1a" }}>
                  {d.fullName} ({Math.round(d.points)} pts)
                </option>
              ))}
            </select>
          </div>
          {/* Points Adjustment */}
          <div>
            <label className="text-xs text-f1text-muted uppercase tracking-wider block mb-2">
              Point Adjustment: <span className={`font-bold ${Number(scenario.adjustPoints) > 0 ? "text-green-400" : Number(scenario.adjustPoints) < 0 ? "text-red-400" : "text-white"}`}>
                {Number(scenario.adjustPoints) > 0 ? "+" : ""}{scenario.adjustPoints}
              </span>
            </label>
            <input
              type="range" min="-200" max="200" step="5"
              className="w-full accent-f1red cursor-pointer"
              value={scenario.adjustPoints}
              onChange={e => setScenario(s => ({ ...s, adjustPoints: e.target.value }))}
            />
            <div className="flex justify-between text-xs text-f1text-dim mt-1">
              <span>−200</span><span>0</span><span>+200</span>
            </div>
          </div>
        </div>

        {/* Scenario Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {[
            { label: "DNF Last 3 Races", pts: -75, icon: "💥" },
            { label: "Won Last 3 Races", pts: +75,  icon: "🏆" },
            { label: "Disqualified",    pts: -50, icon: "⛔" },
            { label: "Perfect Season",  pts: +100, icon: "⚡" },
          ].map(s => (
            <button key={s.label}
              className={`p-3 rounded-xl border text-left transition-all ${
                Number(scenario.adjustPoints) === s.pts
                  ? "border-f1red/50 bg-f1red/10"
                  : "border-white/08 bg-white/02 hover:border-white/15"
              }`}
              onClick={() => setScenario(sc => ({ ...sc, adjustPoints: s.pts }))}
            >
              <div className="text-xl mb-1">{s.icon}</div>
              <p className="text-xs font-semibold text-white leading-tight">{s.label}</p>
              <p className={`text-xs font-bold mt-1 ${s.pts > 0 ? "text-green-400" : "text-red-400"}`}>
                {s.pts > 0 ? "+" : ""}{s.pts} pts
              </p>
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <motion.button
            className="btn-f1 flex items-center gap-2"
            onClick={handleSimulate}
            disabled={simLoading || !summary}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Play size={15} fill="white" />
            {simLoading ? "Simulating..." : "Run Simulation"}
          </motion.button>
          {simResult && (
            <button className="btn-glass flex items-center gap-2" onClick={reset}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>
      </GlassCard>

      {loading && <Loader text="Loading season..." />}
      {simLoading && <Loader text="Computing alternate timeline..." />}

      <AnimatePresence>
        {simResult && !simLoading && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Scenario Summary Banner */}
            <div className="p-4 rounded-xl flex items-center gap-4"
              style={{ background: "rgba(255,215,0,0.06)", border: "1px solid rgba(255,215,0,0.2)" }}>
              <span className="text-2xl">⚡</span>
              <div>
                <p className="font-bold text-white text-sm">
                  What if <span className="text-f1gold">{scenario.driverId}</span> had{" "}
                  <span className={Number(scenario.adjustPoints) > 0 ? "text-green-400" : "text-red-400"}>
                    {Number(scenario.adjustPoints) > 0 ? "+" : ""}{scenario.adjustPoints} points
                  </span> in the {year} season?
                </p>
                <p className="text-xs text-f1text-muted mt-0.5">
                  Revised champion: <span className="text-f1gold font-semibold">{simResult.revisedStandings[0]?.fullName}</span>
                </p>
              </div>
            </div>

            {/* Bar Comparison */}
            {compareData.length > 0 && (
              <GlassCard className="p-6">
                <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted mb-6">
                  Actual vs Simulated — Top 8 Drivers
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={compareData} barCategoryGap="20%" barGap={4}>
                    <XAxis dataKey="name" tick={{ fill: "#8a8a9a", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#5a5a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.02)" }} />
                    <Bar dataKey="actual" name="Actual" fill="rgba(225,6,0,0.5)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="simulated" name="Simulated" fill="#FFD700" radius={[4, 4, 0, 0]} opacity={0.8} />
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex gap-6 justify-center mt-3">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-f1red/60" /><span className="text-xs text-f1text-muted">Actual</span></div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-f1gold" /><span className="text-xs text-f1text-muted">Simulated</span></div>
                </div>
              </GlassCard>
            )}

            {/* Revised Standings Table */}
            <GlassCard className="overflow-hidden">
              <div className="px-6 py-4 border-b border-white/05">
                <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Revised Championship Standings</h3>
              </div>
              <table className="f1-table w-full">
                <thead><tr><th>Pos</th><th>Driver</th><th>Simulated Pts</th><th>Change</th></tr></thead>
                <tbody>
                  {simResult.revisedStandings.slice(0, 15).map((d, i) => {
                    const original = summary.driverStandings.find(s => s.fullName === d.fullName);
                    const origPos  = original ? summary.driverStandings.indexOf(original) + 1 : i + 1;
                    const delta    = origPos - (i + 1);
                    const cls = (i + 1) === 1 ? "p1" : (i + 1) === 2 ? "p2" : (i + 1) === 3 ? "p3" : "default";
                    return (
                      <motion.tr key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                        <td><span className={`pos-badge ${cls}`}>{i + 1}</span></td>
                        <td className={`font-semibold ${d.fullName === scenario.driverId ? "text-f1gold" : "text-white"}`}>
                          {d.fullName}
                          {d.fullName === scenario.driverId && <span className="ml-2 text-xs text-f1gold">(adjusted)</span>}
                        </td>
                        <td className="font-bold text-white">{Math.round(d.points)}</td>
                        <td>
                          {delta !== 0 ? (
                            <span className={`flex items-center gap-1 text-xs font-bold ${delta > 0 ? "text-green-400" : "text-red-400"}`}>
                              {delta > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                              {Math.abs(delta)}
                            </span>
                          ) : <span className="text-f1text-dim text-xs">—</span>}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
