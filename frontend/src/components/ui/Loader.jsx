import { motion } from "framer-motion";

export default function Loader({ text = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20">
      <motion.div
        className="relative w-16 h-16"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      >
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-f1red" />
        <div className="absolute inset-2 rounded-full border-2 border-transparent border-t-f1gold opacity-60"
          style={{ animation: "spin 1.5s linear infinite reverse" }} />
      </motion.div>
      <motion.p
        className="text-xs tracking-widest uppercase text-f1text-muted"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        {text}
      </motion.p>
    </div>
  );
}
