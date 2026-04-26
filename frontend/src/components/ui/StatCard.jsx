import { motion } from "framer-motion";
import CountUp from "react-countup";

export default function StatCard({ label, value, suffix = "", prefix = "", color = "red", delay = 0, icon }) {
  const isNumber = typeof value === "number";
  const glowColor = color === "gold"
    ? "rgba(255,215,0,0.15)"
    : color === "white"
    ? "rgba(255,255,255,0.05)"
    : "rgba(225,6,0,0.12)";

  return (
    <motion.div
      className="glass-card p-6 flex flex-col gap-2 relative overflow-hidden"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      {/* Background glow */}
      <div
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{ background: `radial-gradient(ellipse 80% 80% at 50% 100%, ${glowColor}, transparent)` }}
      />

      {/* Icon */}
      {icon && (
        <div className="text-2xl mb-1" style={{ filter: "drop-shadow(0 0 8px currentColor)" }}>
          {icon}
        </div>
      )}

      {/* Value */}
      <div
        className={`stat-value ${
          color === "gold" ? "text-gradient-gold" :
          color === "white" ? "text-gradient-white" :
          "text-gradient-red"
        }`}
      >
        {prefix}
        {isNumber
          ? <CountUp end={value} duration={1.5} separator="," decimals={value % 1 !== 0 ? 1 : 0} />
          : value}
        {suffix}
      </div>

      {/* Label */}
      <div className="text-xs font-semibold tracking-widest uppercase text-f1text-muted">
        {label}
      </div>

      {/* Bottom accent line */}
      <motion.div
        className="absolute bottom-0 left-0 right-0 h-0.5"
        style={{
          background: color === "gold"
            ? "linear-gradient(90deg, transparent, #FFD700, transparent)"
            : color === "white"
            ? "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)"
            : "linear-gradient(90deg, transparent, #E10600, transparent)"
        }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.8, delay: delay + 0.3 }}
      />
    </motion.div>
  );
}
