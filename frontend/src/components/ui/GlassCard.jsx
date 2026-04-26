import { motion } from "framer-motion";

export default function GlassCard({ children, className = "", hover = true, delay = 0, onClick }) {
  return (
    <motion.div
      className={`glass-card glow-border ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      whileHover={hover ? { y: -3, transition: { duration: 0.2 } } : {}}
      onClick={onClick}
      style={onClick ? { cursor: "pointer" } : {}}
    >
      {children}
    </motion.div>
  );
}
