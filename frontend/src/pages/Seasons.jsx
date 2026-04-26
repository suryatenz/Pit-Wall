import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { getSeasons, getSeasonSummary } from "../api/f1api";
import GlassCard from "../components/ui/GlassCard";
import SectionHeader from "../components/ui/SectionHeader";
import Loader from "../components/ui/Loader";
import { ChevronDown, Trophy, Flag } from "lucide-react";

const DRIVER_COLORS = [
  "#E10600","#FFD700","#00D2BE","#FF8000","#005AFF",
  "#9B59B6","#2ECC71","#E74C3C","#3498DB","#F39C12",
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-4 py-3 text-sm space-y-1">
      <p className="text-xs text-f1text-muted mb-2">Round {label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: {Math.round(p.value)} pts
        </p>
      ))}
    </div>
  );
};

export default function Seasons() {
  const [seasons,   setSeasons]   = useState([]);
  const [year,      setYear]      = useState(2023);
  const [summary,   setSummary]   = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [fetching,  setFetching]  = useState(true);

  useEffect(() => {
    getSeasons().then(d => {
      setSeasons(d.seasons?.sort((a, b) => b - a) || []);
    }).finally(() => setFetching(false));
  }, []);

  const loadSeason = async (y) => {
    setLoading(true);
    setSummary(null);
    try {
      const s = await getSeasonSummary(Number(y));
      setSummary(s);
    } finally { setLoading(false); }
  };

  useEffect(() => { if (!fetching) loadSeason(year); }, [fetching]);

  // Build progression chart data
  const progressionData = (() => {
    if (!summary?.pointsProgression) return [];
    const drivers = [...new Set(summary.pointsProgression.map(r => r.fullName))].slice(0, 5);
    const rounds  = [...new Set(summary.pointsProgression.map(r => r.round))].sort((a, b) => a - b);
    return rounds.map(round => {
      const row = { round };
      drivers.forEach(d => {
        const entry = summary.pointsProgression.find(r => r.round === round && r.fullName === d);
        row[d] = entry?.points ?? null;
      });
      return row;
    });
  })();

  const top5Drivers = summary
    ? [...new Set(summary.pointsProgression?.map(r => r.fullName) || [])].slice(0, 5)
    : [];

  if (fetching) return <div className="min-h-screen flex items-center justify-center"><Loader /></div>;

  return (
    <div className="page-enter min-h-screen px-6 py-24 max-w-6xl mx-auto">
      <SectionHeader eyebrow="Historical Analysis" title="Season Explorer" subtitle="Deep dive into every Formula 1 season from 1950 to 2024" />

      {/* Year Selector */}
      <GlassCard className="p-5 mb-8">
        <div className="flex items-center gap-4 flex-wrap">
          <label className="text-xs text-f1text-muted uppercase tracking-wider font-bold flex-shrink-0">
            Select Season
          </label>
          <div className="relative flex-shrink-0">
            <select
              className="appearance-none bg-transparent border border-white/15 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:border-f1red cursor-pointer"
              value={year}
              onChange={e => { setYear(e.target.value); loadSeason(e.target.value); }}
            >
              {seasons.map(s => (
                <option key={s} value={s} style={{ background: "#0d0d1a" }}>{s}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-f1text-dim pointer-events-none" />
          </div>
          {summary && (
            <div className="flex items-center gap-6 flex-wrap">
              <div>
                <p className="text-xs text-f1text-muted">Champion</p>
                <p className="text-sm font-bold text-f1gold">{summary.champion}</p>
              </div>
              <div>
                <p className="text-xs text-f1text-muted">Races</p>
                <p className="text-sm font-bold text-white">{summary.totalRaces}</p>
              </div>
            </div>
          )}
        </div>
      </GlassCard>

      {loading && <Loader text="Loading season data..." />}

      <AnimatePresence>
        {summary && !loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>

            {/* Championship Points Chart */}
            <GlassCard className="p-6 mb-8">
              <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted mb-6">
                Championship Points Progression — Top 5 Drivers
              </h3>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={progressionData}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="round" label={{ value: "Round", position: "insideBottom", fill: "#5a5a6a", fontSize: 11 }}
                    tick={{ fill: "#5a5a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#5a5a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ color: "#8a8a9a", fontSize: 12, paddingTop: 16 }} />
                  {top5Drivers.map((d, i) => (
                    <Line key={d} type="monotone" dataKey={d} stroke={DRIVER_COLORS[i]}
                      strokeWidth={i === 0 ? 2.5 : 1.5}
                      dot={false} activeDot={{ r: 5 }} connectNulls />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </GlassCard>

            <div className="grid md:grid-cols-2 gap-6 mb-8">

              {/* Driver Standings */}
              <GlassCard className="overflow-hidden">
                <div className="px-6 py-4 border-b border-white/5 flex items-center gap-2">
                  <Trophy size={14} className="text-f1gold" />
                  <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Driver Championship</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  <table className="f1-table w-full">
                    <thead><tr><th>Pos</th><th>Driver</th><th>Pts</th><th>Wins</th></tr></thead>
                    <tbody>
                      {summary.driverStandings.slice(0, 15).map((d, i) => {
                        const cls = d.position === 1 ? "p1" : d.position === 2 ? "p2" : d.position === 3 ? "p3" : "default";
                        return (
                          <tr key={i}>
                            <td><span className={`pos-badge ${cls}`}>{d.position}</span></td>
                            <td>
                              <div>
                                <p className="text-white font-semibold text-sm">{d.fullName}</p>
                                <p className="text-xs text-f1text-dim">{d.nationality}</p>
                              </div>
                            </td>
                            <td className="font-bold text-white">{Math.round(d.points)}</td>
                            <td className="text-f1gold font-semibold">{d.wins}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </GlassCard>

              {/* Constructor Standings */}
              <GlassCard className="overflow-hidden">
                <div className="px-6 py-4 border-b border-white/5 flex items-center gap-2">
                  <Flag size={14} className="text-f1red" />
                  <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Constructor Championship</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  <table className="f1-table w-full">
                    <thead><tr><th>Pos</th><th>Team</th><th>Pts</th><th>Wins</th></tr></thead>
                    <tbody>
                      {summary.constructorStandings.map((c, i) => {
                        const cls = c.position === 1 ? "p1" : c.position === 2 ? "p2" : c.position === 3 ? "p3" : "default";
                        return (
                          <tr key={i}>
                            <td><span className={`pos-badge ${cls}`}>{c.position}</span></td>
                            <td className="font-semibold text-white">{c.name}</td>
                            <td className="font-bold text-white">{Math.round(c.points)}</td>
                            <td className="text-f1gold font-semibold">{c.wins}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </GlassCard>
            </div>

            {/* Race Winners */}
            <GlassCard className="p-6">
              <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted mb-5">
                {year} Race Calendar & Winners
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {summary.raceWinners.map((r, i) => (
                  <motion.div key={i}
                    className="p-3 rounded-xl"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-f1text-dim font-mono">R{String(r.round).padStart(2, "0")}</span>
                      <span className="text-xs text-f1text-muted truncate">{r.raceName}</span>
                    </div>
                    <p className="text-sm font-bold text-white">{r.fullName}</p>
                    <p className="text-xs text-f1text-muted">{r.team}</p>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
