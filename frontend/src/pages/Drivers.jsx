import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { getDrivers, getDriverProfile, compareDrivers } from "../api/f1api";
import GlassCard from "../components/ui/GlassCard";
import SectionHeader from "../components/ui/SectionHeader";
import StatCard from "../components/ui/StatCard";
import Loader from "../components/ui/Loader";
import { Search, Trophy, Target, TrendingUp, Flag } from "lucide-react";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-4 py-3 text-sm">
      <p className="text-f1text-muted mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {p.value} pts</p>
      ))}
    </div>
  );
};

function DriverSearch({ drivers, selected, onSelect, placeholder, color }) {
  const [query, setQuery] = useState("");
  const filtered = drivers.filter(d =>
    !query || d.fullName.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 30);

  return (
    <div className="relative">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-f1text-dim" />
        <input
          type="text"
          className="w-full bg-transparent border border-white/10 rounded-lg pl-9 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-f1red placeholder-f1text-dim"
          placeholder={placeholder}
          value={query || selected?.fullName || ""}
          onChange={e => { setQuery(e.target.value); onSelect(null); }}
        />
      </div>
      {query && (
        <div className="absolute top-full left-0 right-0 z-20 mt-1 glass-card rounded-xl overflow-hidden max-h-48 overflow-y-auto">
          {filtered.map(d => (
            <button key={d.driverId}
              className="w-full px-4 py-2.5 text-left text-sm hover:bg-white/5 transition-colors flex items-center justify-between"
              onClick={() => { onSelect(d); setQuery(""); }}
            >
              <span className="text-white">{d.fullName}</span>
              <span className="text-xs text-f1text-dim">{d.nationality}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Drivers() {
  const [drivers,  setDrivers]  = useState([]);
  const [d1,       setD1]       = useState(null);
  const [d2,       setD2]       = useState(null);
  const [profile1, setProfile1] = useState(null);
  const [profile2, setProfile2] = useState(null);
  const [h2h,      setH2H]      = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(true);
  const [tab,      setTab]      = useState("profile");

  useEffect(() => {
    getDrivers().then(d => setDrivers(d)).finally(() => setFetching(false));
  }, []);

  const loadProfile = async (driver, setProfile) => {
    if (!driver) return;
    setLoading(true);
    try {
      const p = await getDriverProfile(driver.driverId);
      setProfile(p);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadProfile(d1, setProfile1); }, [d1]);
  useEffect(() => { loadProfile(d2, setProfile2); }, [d2]);

  const handleCompare = async () => {
    if (!d1 || !d2) return;
    setLoading(true);
    try {
      const res = await compareDrivers(d1.driverId, d2.driverId);
      setH2H(res);
      setTab("h2h");
    } finally { setLoading(false); }
  };

  if (fetching) return <div className="min-h-screen flex items-center justify-center"><Loader /></div>;

  const radarData1 = profile1 ? Object.entries(profile1.radarStats).map(([k, v]) => ({
    stat: k.charAt(0).toUpperCase() + k.slice(1), A: v, B: profile2?.radarStats?.[k] ?? 0,
  })) : [];

  return (
    <div className="page-enter min-h-screen px-6 py-24 max-w-6xl mx-auto">
      <SectionHeader eyebrow="Driver Intelligence" title="Driver DNA" subtitle="Deep career analysis and head-to-head comparison engine" />

      {/* Driver Selectors */}
      <div className="grid md:grid-cols-2 gap-5 mb-8">
        <GlassCard className="p-5">
          <p className="text-xs text-f1red font-bold tracking-widest uppercase mb-3">Driver 1</p>
          <DriverSearch drivers={drivers} selected={d1} onSelect={setD1} placeholder="Search driver..." color="#E10600" />
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs text-f1gold font-bold tracking-widest uppercase mb-3">Driver 2 (optional)</p>
          <DriverSearch drivers={drivers} selected={d2} onSelect={setD2} placeholder="Compare with..." color="#FFD700" />
        </GlassCard>
      </div>

      {d1 && d2 && (
        <div className="flex justify-center mb-8">
          <motion.button
            className="btn-f1 py-3 px-8"
            onClick={handleCompare}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            Compare Head to Head
          </motion.button>
        </div>
      )}

      {loading && <Loader text="Analyzing driver data..." />}

      {/* Tabs */}
      {(profile1 || h2h) && !loading && (
        <div className="flex gap-1 mb-8 p-1 rounded-xl w-fit"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
          {["profile", "radar", "seasons", ...(h2h ? ["h2h"] : [])].map(t => (
            <button key={t}
              className={`px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                tab === t ? "bg-f1red text-white" : "text-f1text-muted hover:text-white"
              }`}
              onClick={() => setTab(t)}
            >
              {t === "h2h" ? "Head to Head" : t}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* ── Profile Tab ── */}
        {tab === "profile" && profile1 && !loading && (
          <motion.div key="profile" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {/* Driver Card */}
              <GlassCard className="p-6">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-f1red/10 border border-f1red/20 flex items-center justify-center text-2xl font-racing text-f1red">
                    {profile1.code || "??"}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{profile1.fullName}</h2>
                    <p className="text-sm text-f1text-muted">{profile1.nationality}</p>
                    <p className="text-xs text-f1text-dim mt-1">DOB: {profile1.dob}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Races",     value: profile1.career.totalRaces,  color: "white" },
                    { label: "Wins",      value: profile1.career.wins,        color: "gold"  },
                    { label: "Podiums",   value: profile1.career.podiums,     color: "red"   },
                    { label: "Avg Finish",value: profile1.career.avgFinish,   color: "white" },
                    { label: "Win Rate",  value: profile1.career.winRate,     suffix: "%", color: "gold" },
                    { label: "DNFs",      value: profile1.career.dnfs,        color: "white" },
                  ].map((s, i) => <StatCard key={s.label} {...s} delay={i * 0.05} />)}
                </div>
              </GlassCard>

              {/* Circuit wins */}
              <GlassCard className="p-6">
                <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted mb-4">Best Circuits</h3>
                <div className="space-y-2">
                  {profile1.circuitWins.slice(0, 8).map((c, i) => (
                    <motion.div key={i}
                      className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                      initial={{ opacity: 0, x: -15 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <div>
                        <p className="text-sm text-white font-medium">{c.circuitName}</p>
                        <p className="text-xs text-f1text-dim">{c.country}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-f1gold font-racing text-xl">{c.wins}</span>
                        <Trophy size={14} className="text-f1gold" />
                      </div>
                    </motion.div>
                  ))}
                  {profile1.circuitWins.length === 0 && (
                    <p className="text-f1text-dim text-sm">No race wins on record</p>
                  )}
                </div>
              </GlassCard>
            </div>
          </motion.div>
        )}

        {/* ── Radar Tab ── */}
        {tab === "radar" && profile1 && !loading && (
          <motion.div key="radar" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <GlassCard className="p-6">
              <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted mb-6">
                Driver Performance Radar
              </h3>
              <ResponsiveContainer width="100%" height={380}>
                <RadarChart data={radarData1}>
                  <PolarGrid stroke="rgba(255,255,255,0.06)" />
                  <PolarAngleAxis dataKey="stat" tick={{ fill: "#8a8a9a", fontSize: 12 }} />
                  <Radar name={profile1.fullName} dataKey="A" stroke="#E10600" fill="#E10600" fillOpacity={0.25} strokeWidth={2} />
                  {profile2 && (
                    <Radar name={profile2.fullName} dataKey="B" stroke="#FFD700" fill="#FFD700" fillOpacity={0.15} strokeWidth={2} />
                  )}
                  <Legend wrapperStyle={{ color: "#8a8a9a", fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "rgba(13,13,26,0.95)", border: "1px solid rgba(225,6,0,0.2)", borderRadius: 8 }} />
                </RadarChart>
              </ResponsiveContainer>
            </GlassCard>
          </motion.div>
        )}

        {/* ── Seasons Tab ── */}
        {tab === "seasons" && profile1 && !loading && (
          <motion.div key="seasons" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <GlassCard className="p-6">
              <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted mb-6">Season-by-Season Points</h3>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={profile1.seasonPoints}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="year" tick={{ fill: "#5a5a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#5a5a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="totalPoints" name={profile1.fullName}
                    stroke="#E10600" strokeWidth={2} dot={{ fill: "#E10600", r: 3 }}
                    activeDot={{ r: 6, fill: "#E10600" }} />
                  {profile2 && profile2.seasonPoints && (
                    <Line type="monotone" dataKey="totalPoints" name={profile2.fullName}
                      data={profile2.seasonPoints}
                      stroke="#FFD700" strokeWidth={2} dot={{ fill: "#FFD700", r: 3 }} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </GlassCard>
          </motion.div>
        )}

        {/* ── H2H Tab ── */}
        {tab === "h2h" && h2h && !loading && (
          <motion.div key="h2h" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {/* Driver 1 */}
              <GlassCard className="p-5 text-center">
                <h3 className="text-xs text-f1red font-bold tracking-widest uppercase mb-3">{h2h.driver1.fullName}</h3>
                <p className="stat-value text-gradient-red">{h2h.driver1.wins}</p>
                <p className="text-xs text-f1text-muted mt-1">Career Wins</p>
                <div className="mt-3 text-sm text-f1text-muted">
                  <p>Podiums: <span className="text-white font-semibold">{h2h.driver1.podiums}</span></p>
                  <p>Avg Finish: <span className="text-white font-semibold">{h2h.driver1.avgFinish}</span></p>
                </div>
              </GlassCard>

              {/* VS Panel */}
              <GlassCard className="p-5 flex flex-col items-center justify-center text-center">
                <p className="font-racing text-3xl text-gradient-white mb-2">VS</p>
                {h2h.sharedRaces > 0 ? (
                  <>
                    <p className="text-xs text-f1text-muted mb-3">{h2h.sharedRaces} shared races</p>
                    <div className="w-full h-3 rounded-full overflow-hidden bg-white/5">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: "linear-gradient(90deg, #E10600, #FFD700)" }}
                        initial={{ width: "50%" }}
                        animate={{ width: `${(h2h.d1BeatsD2 / (h2h.d1BeatsD2 + h2h.d2BeatsD1)) * 100}%` }}
                        transition={{ duration: 1, delay: 0.3 }}
                      />
                    </div>
                    <div className="flex justify-between w-full mt-1">
                      <span className="text-xs text-f1red font-bold">{h2h.d1BeatsD2}</span>
                      <span className="text-xs text-f1gold font-bold">{h2h.d2BeatsD1}</span>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-f1text-muted">Different eras — career stats compared</p>
                )}
              </GlassCard>

              {/* Driver 2 */}
              <GlassCard className="p-5 text-center">
                <h3 className="text-xs text-f1gold font-bold tracking-widest uppercase mb-3">{h2h.driver2.fullName}</h3>
                <p className="stat-value text-gradient-gold">{h2h.driver2.wins}</p>
                <p className="text-xs text-f1text-muted mt-1">Career Wins</p>
                <div className="mt-3 text-sm text-f1text-muted">
                  <p>Podiums: <span className="text-white font-semibold">{h2h.driver2.podiums}</span></p>
                  <p>Avg Finish: <span className="text-white font-semibold">{h2h.driver2.avgFinish}</span></p>
                </div>
              </GlassCard>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!profile1 && !loading && (
        <motion.div className="text-center py-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="text-6xl mb-4">🏎️</div>
          <p className="text-f1text-muted">Search for a driver above to begin analysis</p>
        </motion.div>
      )}
    </div>
  );
}
