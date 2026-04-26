import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Trophy, Users, Flag, TrendingUp, Zap, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { globalStats, trainModel, loadModel } from "../api/f1api";
import StatCard from "../components/ui/StatCard";
import GlassCard from "../components/ui/GlassCard";
import SectionHeader from "../components/ui/SectionHeader";
import Loader from "../components/ui/Loader";

const TEAM_COLORS = {
  Ferrari: "#DC0000", Mercedes: "#00D2BE", "Red Bull": "#3671C6",
  McLaren: "#FF8000", Williams: "#005AFF", Lotus: "#FFB800",
  Brabham: "#006F62", "Tyrrell": "#003F87", default: "#E10600",
};

function getTeamColor(name) {
  for (const [key, val] of Object.entries(TEAM_COLORS)) {
    if (name?.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return TEAM_COLORS.default;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-4 py-3 text-sm">
      <p className="font-bold text-white mb-1">{label}</p>
      <p className="text-f1red font-semibold">{payload[0]?.value} wins</p>
    </div>
  );
};

export default function Dashboard() {
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [mlStatus, setMlStatus] = useState(null);
  const [training, setTraining] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const [s, ml] = await Promise.all([globalStats(), loadModel()]);
        setStats(s);
        setMlStatus(ml.status);
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleTrain = async () => {
    setTraining(true);
    try {
      const res = await trainModel();
      setMlStatus("loaded");
      alert(`Model trained! MAE: ${res.mae} positions on ${res.training_samples?.toLocaleString()} samples`);
    } catch {
      alert("Training failed. Make sure data CSVs are in backend/data/");
    } finally {
      setTraining(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader text="Initializing F1 Oracle..." />
    </div>
  );

  if (!stats) return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <GlassCard className="p-10 text-center max-w-lg">
        <div className="text-5xl mb-4">🏎️</div>
        <h2 className="section-title text-gradient-red mb-3">Backend Offline</h2>
        <p className="text-f1text-muted text-sm mb-6">
          Start the FastAPI server: <code className="text-f1red font-mono">uvicorn app.main:app --reload</code>
          <br />Then place your Kaggle CSVs in <code className="text-f1gold font-mono">backend/data/</code>
        </p>
        <button className="btn-f1" onClick={() => window.location.reload()}>
          Retry Connection
        </button>
      </GlassCard>
    </div>
  );

  const winData  = stats.winLeaders?.slice(0, 10) || [];
  const teamData = stats.teamWins?.slice(0, 8) || [];

  return (
    <div className="page-enter min-h-screen px-6 py-24 max-w-7xl mx-auto">

      {/* ── Hero Header ── */}
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <motion.p
          className="text-xs tracking-widest uppercase text-f1red font-bold mb-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          Formula 1 · 1950 — {stats.seasonsRange?.[1]}
        </motion.p>
        <h1 className="font-racing text-5xl md:text-7xl mb-4">
          <span className="text-white">F1 </span>
          <span className="text-gradient-red">ORACLE</span>
        </h1>
        <motion.div
          className="mx-auto h-px bg-gradient-to-r from-transparent via-f1red to-transparent mb-6"
          style={{ width: 200 }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1, delay: 0.4 }}
        />
        <p className="text-f1text-muted text-base max-w-xl mx-auto leading-relaxed">
          AI-powered race predictions · Championship simulations · Driver DNA analysis
        </p>
      </motion.div>

      {/* ── ML Status Banner ── */}
      <motion.div
        className="mb-10 p-4 rounded-xl flex items-center justify-between gap-4 flex-wrap"
        style={{
          background: mlStatus === "loaded"
            ? "rgba(0,200,100,0.06)" : "rgba(225,6,0,0.06)",
          border: `1px solid ${mlStatus === "loaded" ? "rgba(0,200,100,0.2)" : "rgba(225,6,0,0.2)"}`,
        }}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.4 }}
      >
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${mlStatus === "loaded" ? "bg-green-400" : "bg-f1red"} animate-pulse`} />
          <span className="text-sm font-semibold">
            ML Engine:
            <span className={`ml-2 ${mlStatus === "loaded" ? "text-green-400" : "text-f1red"}`}>
              {mlStatus === "loaded" ? "Ready — Model Loaded" : "Not Trained"}
            </span>
          </span>
          {mlStatus !== "loaded" && (
            <span className="text-xs text-f1text-muted">Train the model to unlock race predictions</span>
          )}
        </div>
        {mlStatus !== "loaded" && (
          <button className="btn-f1 text-xs py-2 px-4" onClick={handleTrain} disabled={training}>
            {training ? "Training..." : "Train Model"}
          </button>
        )}
      </motion.div>

      {/* ── Global Stats ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        <StatCard label="Total Races"   value={stats.totalRaces}   color="red"   delay={0.1} icon="🏁" />
        <StatCard label="Total Drivers" value={stats.totalDrivers} color="gold"  delay={0.2} icon="👨‍✈️" />
        <StatCard label="Seasons"       value={stats.totalSeasons} color="white" delay={0.3} icon="📅" />
        <StatCard label="Years of Data" value={stats.seasonsRange?.[1] - stats.seasonsRange?.[0]} color="gold" delay={0.4} icon="⏱️" suffix="yrs" />
      </div>

      {/* ── Charts Row ── */}
      <div className="grid md:grid-cols-2 gap-6 mb-12">

        {/* Driver Win Leaders */}
        <GlassCard className="p-6" delay={0.3}>
          <SectionHeader eyebrow="All Time" title="Win Leaders" />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={winData} layout="vertical" barCategoryGap="20%">
              <XAxis type="number" tick={{ fill: "#5a5a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="fullName" tick={{ fill: "#d0d0e0", fontSize: 11 }} axisLine={false} tickLine={false} width={100} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(225,6,0,0.05)" }} />
              <Bar dataKey="wins" radius={[0, 4, 4, 0]}>
                {winData.map((_, i) => (
                  <Cell key={i} fill={i === 0 ? "#FFD700" : i <= 2 ? "#E10600" : "rgba(225,6,0,0.5)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>

        {/* Constructor Wins */}
        <GlassCard className="p-6" delay={0.4}>
          <SectionHeader eyebrow="All Time" title="Constructor Wins" />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={teamData} layout="vertical" barCategoryGap="20%">
              <XAxis type="number" tick={{ fill: "#5a5a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="team" tick={{ fill: "#d0d0e0", fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,215,0,0.04)" }} />
              <Bar dataKey="wins" radius={[0, 4, 4, 0]}>
                {teamData.map((entry, i) => (
                  <Cell key={i} fill={getTeamColor(entry.team)} opacity={0.8 + i * -0.05} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>
      </div>

      {/* ── Feature Cards ── */}
      <SectionHeader eyebrow="Explore" title="Oracle Features" subtitle="Select a module to begin your analysis" align="center" />
      <div className="grid md:grid-cols-3 gap-5">
        {[
          { icon: <Zap size={24} />, title: "Race Predictor", desc: "AI predicts finishing order for any race using 70 years of data", path: "/predict", color: "#E10600" },
          { icon: <Users size={24} />, title: "Driver DNA", desc: "Full career analysis, radar charts, head-to-head comparisons", path: "/drivers", color: "#FFD700" },
          { icon: <Trophy size={24} />, title: "Season Explorer", desc: "Browse any F1 season: standings, race winners, points charts", path: "/seasons", color: "#00D2BE" },
          { icon: <Flag size={24} />, title: "Circuit Intel", desc: "Track-by-track historical win patterns and dominant teams", path: "/circuits", color: "#FF8000" },
          { icon: <TrendingUp size={24} />, title: "What-If Simulator", desc: "Adjust points and simulate alternate championship outcomes", path: "/simulator", color: "#9B59B6" },
        ].map((feat, i) => (
          <GlassCard
            key={feat.path}
            className="p-6 cursor-pointer"
            delay={0.1 * i}
            onClick={() => navigate(feat.path)}
          >
            <motion.div
              className="mb-4 w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: `${feat.color}20`, color: feat.color, border: `1px solid ${feat.color}30` }}
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              {feat.icon}
            </motion.div>
            <h3 className="font-bold text-base text-white mb-2">{feat.title}</h3>
            <p className="text-xs text-f1text-muted leading-relaxed mb-4">{feat.desc}</p>
            <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: feat.color }}>
              Explore <ChevronRight size={14} />
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
