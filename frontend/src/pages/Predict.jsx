import { useEffect, useState } from "react";
import { motion, AnimatePresence, Reorder, useDragControls } from "framer-motion";
import { getSeasons, getSeasonGridData, getDrivers, predictRace } from "../api/f1api";
import GlassCard from "../components/ui/GlassCard";
import SectionHeader from "../components/ui/SectionHeader";
import Loader from "../components/ui/Loader";
import { Zap, Plus, Trash2, ChevronUp, ChevronDown, ChevronRight, AlertCircle, Users, Calendar, GripVertical } from "lucide-react";

function PosIndicator({ pos }) {
  const cls = pos === 1 ? "p1" : pos === 2 ? "p2" : pos === 3 ? "p3" : "default";
  return <span className={`pos-badge ${cls}`}>{pos}</span>;
}

// Native select styled for the dark theme
function DarkSelect({ value, onChange, children, placeholder, disabled }) {
  return (
    <select
      disabled={disabled}
      value={value}
      onChange={onChange}
      style={{ background: "#0d0d1a", colorScheme: "dark" }}
      className="w-full border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:border-f1red focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed transition-colors hover:border-white/20"
    >
      {placeholder && <option value="">{placeholder}</option>}
      {children}
    </select>
  );
}

function DraggableEntry({ entry, i, activeDrivers, gridData, updateEntry, removeEntry, canRemove }) {
  const controls = useDragControls();
  const isP1 = i === 0;
  return (
    <Reorder.Item
      value={entry}
      dragListener={false}
      dragControls={controls}
      style={{ listStyle: "none" }}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: i * 0.04 }}
      whileDrag={{
        scale: 1.02,
        boxShadow: "0 12px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(225,6,0,0.3)",
        zIndex: 50,
        borderRadius: "12px",
      }}
    >
      <div className="flex items-center gap-3 py-1">
        {/* Drag grip */}
        <div
          className="touch-none flex-shrink-0 cursor-grab active:cursor-grabbing text-white/20 hover:text-f1red transition-colors"
          onPointerDown={e => controls.start(e)}
        >
          <GripVertical size={16} />
        </div>

        {/* Position badge */}
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 select-none"
          style={{
            background: isP1 ? "rgba(255,215,0,0.15)" : "rgba(255,255,255,0.05)",
            border:     isP1 ? "1px solid rgba(255,215,0,0.3)" : "1px solid rgba(255,255,255,0.08)",
            color:      isP1 ? "#FFD700" : "#8a8a9a",
          }}
        >
          P{i + 1}
        </div>

        {/* Driver */}
        <div className="flex-1">
          <DarkSelect
            value={entry.driverId}
            onChange={e => updateEntry(entry.id, "driverId", e.target.value)}
            placeholder="Select driver..."
          >
            {activeDrivers.map(d => (
              <option key={d.driverId} value={d.driverId}>{d.fullName}</option>
            ))}
          </DarkSelect>
        </div>

        {/* Constructor */}
        <div className="flex-1">
          <DarkSelect
            value={entry.constructorId}
            onChange={e => updateEntry(entry.id, "constructorId", e.target.value)}
            placeholder="Select team..."
          >
            {(gridData?.constructors || []).map(c => (
              <option key={c.constructorId} value={c.constructorId}>{c.team}</option>
            ))}
          </DarkSelect>
        </div>

        {/* Remove */}
        {canRemove && (
          <button
            type="button"
            onClick={() => removeEntry(entry.id)}
            className="text-white/20 hover:text-f1red transition-colors flex-shrink-0"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </Reorder.Item>
  );
}

export default function Predict() {
  const [seasons,    setSeasons]    = useState([]);
  const [year,       setYear]       = useState("");
  const [gridData,   setGridData]   = useState(null);   // { circuits, drivers, constructors }
  const [circuitId,  setCircuitId]  = useState("");
  const [entries,    setEntries]    = useState([
    { id: 1, driverId: "", constructorId: "", grid: 1 },
    { id: 2, driverId: "", constructorId: "", grid: 2 },
    { id: 3, driverId: "", constructorId: "", grid: 3 },
  ]);
  const [results,      setResults]      = useState(null);
  const [loadingGrid,  setLoadingGrid]  = useState(false);
  const [predicting,   setPredicting]   = useState(false);
  const [fetching,     setFetching]     = useState(true);
  const [gridError,    setGridError]    = useState("");
  const [allDrivers,   setAllDrivers]   = useState([]);   // full driver roster
  const [driverScope,  setDriverScope]  = useState("year"); // "year" | "all"

  // Load seasons + full driver list once
  useEffect(() => {
    Promise.all([
      getSeasons().then(d => setSeasons(d.seasons?.sort((a, b) => b - a) || [])),
      getDrivers().then(d => setAllDrivers(Array.isArray(d) ? d : (d.drivers || []))),
    ]).finally(() => setFetching(false));
  }, []);

  // When year changes → fetch circuits + drivers + constructors for that year
  const handleYearChange = async (y) => {
    setYear(y);
    setCircuitId("");
    setGridData(null);
    setResults(null);
    setGridError("");
    setEntries([
      { id: 1, driverId: "", constructorId: "", grid: 1 },
      { id: 2, driverId: "", constructorId: "", grid: 2 },
      { id: 3, driverId: "", constructorId: "", grid: 3 },
    ]);
    setDriverScope("year");  // reset scope on year change
    if (!y) return;
    setLoadingGrid(true);
    try {
      const data = await getSeasonGridData(y);
      setGridData(data);
    } catch (err) {
      setGridError(`Could not load ${y} season data. Is the backend running?`);
      setGridData(null);
    } finally {
      setLoadingGrid(false);
    }
  };

  const addEntry = () =>
    setEntries(e => [...e, { id: Date.now(), driverId: "", constructorId: "", grid: e.length + 1 }]);

  const removeEntry = (id) =>
    setEntries(e => e.filter(r => r.id !== id).map((r, idx) => ({ ...r, grid: idx + 1 })));

  const reorderEntries = (newOrder) =>
    setEntries(newOrder.map((e, idx) => ({ ...e, grid: idx + 1 })));

  const updateEntry = (id, field, val) => {
    setEntries(e => e.map(row => {
      if (row.id !== id) return row;
      const updated = { ...row, [field]: val };
      if (field === "driverId" && gridData) {
        const driver = gridData.drivers.find(d => String(d.driverId) === String(val));
        if (driver) updated.constructorId = String(driver.constructorId);
        else if (driverScope === "all") updated.constructorId = "";
      }
      return updated;
    }));
  };

  // Drivers shown in the grid builder dropdown
  const activeDrivers = driverScope === "year"
    ? (gridData?.drivers || [])
    : allDrivers;

  const handlePredict = async () => {
    const valid = entries.filter(e => e.driverId && e.constructorId && circuitId);
    if (valid.length < 2) return alert("Add at least 2 complete driver entries");
    if (!circuitId)       return alert("Please select a circuit");

    setPredicting(true);
    setResults(null);
    try {
      const payload = valid.map(e => ({
        driverId:      Number(e.driverId),
        constructorId: Number(e.constructorId),
        circuitId:     Number(circuitId),
        grid:          Number(e.grid),
        year:          Number(year),
        driverName:    activeDrivers.find(d => String(d.driverId) === String(e.driverId))?.fullName || "",
        teamName:      gridData?.constructors.find(c => String(c.constructorId) === String(e.constructorId))?.team || "",
      }));
      const res = await predictRace(payload);
      setResults(res.predictions);
    } catch (err) {
      alert(err?.response?.data?.detail || "Prediction failed. Make sure the model is trained on the Dashboard.");
    } finally {
      setPredicting(false);
    }
  };

  if (fetching) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader text="Loading seasons..." />
    </div>
  );

  const isReady = year && gridData && circuitId;

  return (
    <div className="page-enter min-h-screen px-6 py-24 max-w-5xl mx-auto">
      <SectionHeader
        eyebrow="AI Engine"
        title="Race Predictor"
        subtitle="Pick a season → pick a race → build your grid → get AI predictions"
      />

      {/* ── Step 1: Year ── */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-7 h-7 rounded-full bg-f1red flex items-center justify-center text-xs font-bold text-white flex-shrink-0">1</div>
        <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Select Season Year</h3>
        {year && <span className="text-xs font-bold text-f1red">{year} selected</span>}
      </div>
      <div
        className="mb-6 p-4 rounded-2xl"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
          {seasons.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => handleYearChange(String(s))}
              style={{
                background:    String(year) === String(s) ? "#E10600" : "rgba(255,255,255,0.05)",
                border:        String(year) === String(s) ? "1px solid #E10600" : "1px solid rgba(255,255,255,0.1)",
                color:         String(year) === String(s) ? "#fff" : "#8a8a9a",
                borderRadius:  "8px",
                padding:       "6px 4px",
                fontSize:      "12px",
                fontWeight:    "700",
                cursor:        "pointer",
                transition:    "all 0.2s",
                width:         "100%",
              }}
              onMouseEnter={e => { if (String(year) !== String(s)) { e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.25)"; }}}
              onMouseLeave={e => { if (String(year) !== String(s)) { e.currentTarget.style.color = "#8a8a9a"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Loading grid data spinner */}
      {loadingGrid && (
        <div className="flex items-center gap-3 mb-6 px-2">
          <div className="f1-spinner w-5 h-5 border-2" />
          <span className="text-sm text-f1text-muted">Loading {year} season data...</span>
        </div>
      )}

      {/* Grid error */}
      {gridError && !loadingGrid && (
        <div className="flex items-center gap-3 mb-6 px-4 py-3 rounded-xl"
          style={{ background: "rgba(225,6,0,0.08)", border: "1px solid rgba(225,6,0,0.25)" }}>
          <AlertCircle size={16} className="text-f1red flex-shrink-0" />
          <span className="text-sm text-red-300">{gridError}</span>
        </div>
      )}

      {/* ── Step 2: Circuit ── */}
      <AnimatePresence>
        {gridData && !loadingGrid && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-7 h-7 rounded-full bg-f1red flex items-center justify-center text-xs font-bold text-white flex-shrink-0">2</div>
              <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Select Circuit — {year}</h3>
              <span className="text-xs text-f1text-dim">({gridData.circuits.length} races)</span>
            </div>
            <GlassCard className="p-5 mb-6" hover={false}>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {gridData.circuits.map(c => (
                  <motion.button
                    key={c.circuitId}
                    onClick={() => setCircuitId(String(c.circuitId))}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      String(circuitId) === String(c.circuitId)
                        ? "border-f1red/60 bg-f1red/10 text-white"
                        : "border-white/06 text-f1text-muted hover:border-white/15 hover:text-white"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <p className="text-xs font-semibold leading-tight">{c.circuitName}</p>
                    <p className="text-xs text-f1text-dim mt-0.5">{c.country}</p>
                  </motion.button>
                ))}
              </div>
            </GlassCard>

            {/* ── Step 3: Grid Builder ── */}
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <div className="w-7 h-7 rounded-full bg-f1red flex items-center justify-center text-xs font-bold text-white flex-shrink-0">3</div>
              <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Build Your Grid</h3>

              {/* Driver scope toggle */}
              <div className="flex items-center ml-auto rounded-lg overflow-hidden"
                style={{ border: "1px solid rgba(255,255,255,0.1)", background: "rgba(0,0,0,0.3)" }}>
                {[
                  { value: "year", label: `${year} Drivers`, icon: <Calendar size={11} /> },
                  { value: "all",  label: "All F1 Drivers",  icon: <Users size={11} /> },
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDriverScope(opt.value)}
                    style={{
                      background:   driverScope === opt.value ? "#E10600" : "transparent",
                      color:        driverScope === opt.value ? "#fff" : "#8a8a9a",
                      border:       "none",
                      padding:      "5px 12px",
                      fontSize:     "11px",
                      fontWeight:   "700",
                      cursor:       "pointer",
                      display:      "flex",
                      alignItems:   "center",
                      gap:          "5px",
                      transition:   "all 0.2s",
                      letterSpacing:"0.04em",
                      textTransform:"uppercase",
                    }}
                    onMouseEnter={e => { if (driverScope !== opt.value) e.currentTarget.style.color = "#e0e0e0"; }}
                    onMouseLeave={e => { if (driverScope !== opt.value) e.currentTarget.style.color = "#8a8a9a"; }}
                  >
                    {opt.icon}{opt.label}
                  </button>
                ))}
              </div>

              {driverScope === "year" && (
                <span className="text-xs text-f1text-dim w-full ml-10">Selecting a driver auto-fills their {year} team</span>
              )}
              {driverScope === "all" && (
                <span className="text-xs text-f1text-dim w-full ml-10">Showing all {allDrivers.length} F1 drivers — pick team manually</span>
              )}
            </div>
            <GlassCard className="p-5 mb-6" hover={false}>
              <Reorder.Group
                axis="y"
                values={entries}
                onReorder={reorderEntries}
                style={{ listStyle: "none", padding: 0, margin: 0 }}
                className="space-y-2"
              >
                {entries.map((entry, i) => (
                  <DraggableEntry
                    key={entry.id}
                    entry={entry}
                    i={i}
                    activeDrivers={activeDrivers}
                    gridData={gridData}
                    updateEntry={updateEntry}
                    removeEntry={removeEntry}
                    canRemove={entries.length > 2}
                  />
                ))}
              </Reorder.Group>

              <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/05">
                <button type="button" className="btn-glass text-xs py-2 px-4 flex items-center gap-2" onClick={addEntry}>
                  <Plus size={13} /> Add Driver
                </button>
                <span className="text-xs text-f1text-dim flex items-center gap-1.5">
                  <GripVertical size={12} className="text-white/30" />
                  drag to reorder · {entries.length} drivers
                </span>
              </div>
            </GlassCard>

            {/* ── Step 4: Predict ── */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-7 h-7 rounded-full bg-f1red flex items-center justify-center text-xs font-bold text-white flex-shrink-0">4</div>
              <h3 className="text-xs font-bold tracking-widest uppercase text-f1text-muted">Run Prediction</h3>
            </div>

            {/* Summary bar */}
            {isReady && (
              <motion.div
                className="mb-5 px-4 py-3 rounded-xl flex items-center gap-4 flex-wrap"
                style={{ background: "rgba(225,6,0,0.06)", border: "1px solid rgba(225,6,0,0.2)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <span className="text-xs text-f1text-muted">Season:</span>
                <span className="text-sm font-bold text-f1red">{year}</span>
                <ChevronRight size={12} className="text-f1text-dim" />
                <span className="text-xs text-f1text-muted">Circuit:</span>
                <span className="text-sm font-bold text-white">
                  {gridData.circuits.find(c => String(c.circuitId) === circuitId)?.circuitName}
                </span>
                <ChevronRight size={12} className="text-f1text-dim" />
                <span className="text-xs text-f1text-muted">Grid:</span>
                <span className="text-sm font-bold text-white">{entries.filter(e => e.driverId).length} drivers</span>
              </motion.div>
            )}

            <div className="flex justify-center mb-10">
              <motion.button
                className="btn-f1 text-base py-4 px-12 flex items-center gap-3"
                onClick={handlePredict}
                disabled={predicting || !isReady}
                whileHover={{ scale: isReady ? 1.03 : 1 }}
                whileTap={{ scale: isReady ? 0.97 : 1 }}
                style={{ opacity: isReady ? 1 : 0.5 }}
              >
                <Zap size={18} fill="white" />
                {predicting ? "Oracle Predicting..." : "Predict Race Outcome"}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Results ── */}
      <AnimatePresence>
        {predicting && <Loader text="Oracle is analyzing race patterns..." />}
        {results && !predicting && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <GlassCard className="overflow-hidden">
              <div className="px-6 py-4 border-b border-white/05 flex items-center justify-between">
                <div>
                  <h3 className="font-racing text-xl text-gradient-red">Predicted Finishing Order</h3>
                  <p className="text-xs text-f1text-muted mt-0.5">
                    {gridData?.circuits.find(c => String(c.circuitId) === circuitId)?.circuitName} · {year}
                  </p>
                </div>
                <span className="text-xs text-f1text-dim">{results.length} drivers</span>
              </div>
              <table className="f1-table w-full">
                <thead>
                  <tr>
                    <th>Pos</th>
                    <th>Driver</th>
                    <th>Team</th>
                    <th>Grid</th>
                    <th>Confidence</th>
                    <th>Δ Pos</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => {
                    const delta = r.grid - r.predicted_position;
                    return (
                      <motion.tr
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.06 }}
                      >
                        <td><PosIndicator pos={r.predicted_position} /></td>
                        <td className="font-semibold text-white">{r.driverName}</td>
                        <td className="text-f1text-muted">{r.teamName}</td>
                        <td className="text-f1text-muted">P{r.grid}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 rounded-full bg-white/05 overflow-hidden">
                              <motion.div
                                className="h-full rounded-full"
                                style={{ background: r.confidence > 40 ? "#E10600" : "rgba(225,6,0,0.4)" }}
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, r.confidence * 2)}%` }}
                                transition={{ delay: 0.3 + i * 0.05, duration: 0.6 }}
                              />
                            </div>
                            <span className="text-xs text-f1text-muted w-10 text-right">{r.confidence}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`text-xs font-bold flex items-center gap-0.5 ${
                            delta > 0 ? "text-green-400" : delta < 0 ? "text-red-400" : "text-f1text-dim"
                          }`}>
                            {delta > 0 ? <ChevronUp size={12} /> : delta < 0 ? <ChevronDown size={12} /> : null}
                            {delta !== 0 ? Math.abs(delta) : "—"}
                          </span>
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

      {/* Empty state */}
      {!year && !fetching && (
        <motion.div className="text-center py-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="text-5xl mb-4">🏎️</div>
          <p className="text-f1text-muted">Select a season year above to begin</p>
        </motion.div>
      )}
    </div>
  );
}
