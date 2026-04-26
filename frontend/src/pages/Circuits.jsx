import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { getCircuits, getCircuitStats } from "../api/f1api";
import GlassCard from "../components/ui/GlassCard";
import SectionHeader from "../components/ui/SectionHeader";
import Loader from "../components/ui/Loader";
import { Search, MapPin, Trophy, TrendingUp } from "lucide-react";

const COUNTRY_FLAGS = {
  "UK": "🇬🇧", "Germany": "🇩🇪", "Italy": "🇮🇹", "Monaco": "🇲🇨",
  "Spain": "🇪🇸", "Belgium": "🇧🇪", "France": "🇫🇷", "Hungary": "🇭🇺",
  "Brazil": "🇧🇷", "Japan": "🇯🇵", "Australia": "🇦🇺", "Canada": "🇨🇦",
  "USA": "🇺🇸", "Austria": "🇦🇹", "Netherlands": "🇳🇱", "Singapore": "🇸🇬",
  "Mexico": "🇲🇽", "Azerbaijan": "🇦🇿", "Bahrain": "🇧🇭", "Saudi Arabia": "🇸🇦",
  "UAE": "🇦🇪", "Qatar": "🇶🇦", "China": "🇨🇳", "Portugal": "🇵🇹",
};

function getFlag(country) {
  for (const [k, v] of Object.entries(COUNTRY_FLAGS)) {
    if (country?.toLowerCase().includes(k.toLowerCase())) return v;
  }
  return "🏁";
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-4 py-3 text-sm">
      <p className="text-white font-bold">{payload[0]?.payload?.fullName || payload[0]?.payload?.team}</p>
      <p className="text-f1red font-semibold">{payload[0]?.value} wins</p>
    </div>
  );
};

export default function Circuits() {
  const [circuits, setCircuits]   = useState([]);
  const [filtered, setFiltered]   = useState([]);
  const [selected, setSelected]   = useState(null);
  const [stats,    setStats]      = useState(null);
  const [loading,  setLoading]    = useState(false);
  const [fetching, setFetching]   = useState(true);
  const [query,    setQuery]      = useState("");

  useEffect(() => {
    getCircuits().then(d => {
      setCircuits(d);
      setFiltered(d);
    }).finally(() => setFetching(false));
  }, []);

  useEffect(() => {
    if (!query) { setFiltered(circuits); return; }
    setFiltered(circuits.filter(c =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.country?.toLowerCase().includes(query.toLowerCase())
    ));
  }, [query, circuits]);

  const loadCircuit = async (circuit) => {
    setSelected(circuit);
    setLoading(true);
    setStats(null);
    try {
      const s = await getCircuitStats(circuit.circuitId);
      setStats(s);
    } finally { setLoading(false); }
  };

  if (fetching) return <div className="min-h-screen flex items-center justify-center"><Loader /></div>;

  return (
    <div className="page-enter min-h-screen px-6 py-24 max-w-7xl mx-auto">
      <SectionHeader eyebrow="Track Intelligence" title="Circuit Intel" subtitle="Historical dominance patterns for every Formula 1 circuit" />

      <div className="grid md:grid-cols-3 gap-6">

        {/* Circuit List */}
        <div className="md:col-span-1">
          <GlassCard className="p-4 mb-3" hover={false}>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-f1text-dim" />
              <input
                type="text"
                placeholder="Search circuits..."
                className="w-full bg-transparent pl-9 pr-3 py-2 text-sm text-white border border-white/10 rounded-lg focus:outline-none focus:border-f1red placeholder-f1text-dim"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </div>
          </GlassCard>
          <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {filtered.map((c, i) => (
              <motion.button
                key={c.circuitId}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  selected?.circuitId === c.circuitId
                    ? "border-f1red/40 bg-f1red/08"
                    : "border-white/06 bg-white/02 hover:border-white/12 hover:bg-white/04"
                }`}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.4) }}
                onClick={() => loadCircuit(c)}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl flex-shrink-0">{getFlag(c.country)}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{c.name}</p>
                    <p className="text-xs text-f1text-muted truncate">{c.location}, {c.country}</p>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Circuit Details */}
        <div className="md:col-span-2">
          {!selected && (
            <div className="flex flex-col items-center justify-center h-80 text-center">
              <MapPin size={48} className="text-f1text-dim mb-4" />
              <p className="text-f1text-muted">Select a circuit to view historical stats</p>
            </div>
          )}
          {loading && <Loader text="Loading circuit data..." />}
          <AnimatePresence>
            {stats && !loading && (
              <motion.div
                key={stats.circuitId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                {/* Header */}
                <GlassCard className="p-6">
                  <div className="flex items-start gap-4">
                    <span className="text-4xl">{getFlag(stats.country)}</span>
                    <div>
                      <h2 className="text-2xl font-racing text-gradient-white">{stats.name}</h2>
                      <p className="text-f1text-muted mt-1 flex items-center gap-1">
                        <MapPin size={12} /> {stats.location}, {stats.country}
                      </p>
                      <div className="flex gap-5 mt-3">
                        <div>
                          <p className="text-xs text-f1text-muted">Total Races</p>
                          <p className="font-bold text-white">{stats.totalRaces}</p>
                        </div>
                        <div>
                          <p className="text-xs text-f1text-muted">Pole → Win Conv.</p>
                          <p className="font-bold text-f1gold">{stats.poleConversionRate}%</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </GlassCard>

                <div className="grid md:grid-cols-2 gap-5">
                  {/* Top Drivers */}
                  <GlassCard className="p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Trophy size={14} className="text-f1gold" />
                      <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Most Wins — Drivers</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={stats.topDrivers.slice(0, 8)} layout="vertical" barCategoryGap="25%">
                        <XAxis type="number" tick={{ fill: "#5a5a6a", fontSize: 10 }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="fullName" tick={{ fill: "#d0d0e0", fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(225,6,0,0.04)" }} />
                        <Bar dataKey="wins" radius={[0, 4, 4, 0]}>
                          {stats.topDrivers.slice(0, 8).map((_, i) => (
                            <Cell key={i} fill={i === 0 ? "#FFD700" : i <= 2 ? "#E10600" : "rgba(225,6,0,0.45)"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </GlassCard>

                  {/* Top Teams */}
                  <GlassCard className="p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp size={14} className="text-f1red" />
                      <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Dominant Teams</h3>
                    </div>
                    <div className="space-y-3">
                      {stats.topTeams.map((t, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-xs text-f1text-dim w-5">#{i + 1}</span>
                          <div className="flex-1">
                            <div className="flex justify-between mb-1">
                              <span className="text-sm text-white font-medium">{t.team}</span>
                              <span className="text-xs text-f1gold font-bold">{t.wins}W</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                              <motion.div
                                className="h-full rounded-full"
                                style={{ background: i === 0 ? "#FFD700" : "#E10600" }}
                                initial={{ width: 0 }}
                                animate={{ width: `${(t.wins / stats.topTeams[0].wins) * 100}%` }}
                                transition={{ duration: 0.8, delay: i * 0.1 }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                </div>

                {/* Recent Winners */}
                <GlassCard className="p-5">
                  <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted mb-4">Recent Winners</h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {stats.yearlyWinners.slice(0, 8).map((w, i) => (
                      <motion.div key={i}
                        className="p-3 rounded-xl"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <p className="text-xs text-f1text-dim font-mono mb-1">{w.year}</p>
                        <p className="text-sm font-bold text-white">{w.fullName}</p>
                        <p className="text-xs text-f1text-muted">{w.team}</p>
                      </motion.div>
                    ))}
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
