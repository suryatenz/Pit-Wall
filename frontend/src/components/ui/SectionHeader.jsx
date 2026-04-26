import { motion } from "framer-motion";

export default function SectionHeader({ eyebrow, title, subtitle, align = "left" }) {
  const isCenter = align === "center";
  return (
    <motion.div
      className={`mb-10 ${isCenter ? "text-center" : ""}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {eyebrow && (
        <p className="text-xs font-bold tracking-widest uppercase text-f1red mb-2">
          {eyebrow}
        </p>
      )}
      <h2 className="section-title text-gradient-white">{title}</h2>
      {!isCenter && <div className="red-line" />}
      {isCenter && (
        <motion.div
          className="mx-auto mt-3 mb-4 h-0.5 bg-gradient-to-r from-transparent via-f1red to-transparent"
          style={{ width: 80 }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        />
      )}
      {subtitle && (
        <p className="text-sm text-f1text-muted max-w-xl mt-2" style={isCenter ? { margin: "0.5rem auto 0" } : {}}>
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
