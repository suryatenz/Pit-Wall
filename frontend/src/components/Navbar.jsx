import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Zap } from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard",  path: "/" },
  { label: "Predict",    path: "/predict" },
  { label: "Drivers",    path: "/drivers" },
  { label: "Seasons",    path: "/seasons" },
  { label: "Circuits",   path: "/circuits" },
  { label: "Simulator",  path: "/simulator" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <motion.nav
        className="fixed top-0 left-0 right-0 z-50 px-6 py-4"
        style={{
          background: scrolled
            ? "rgba(8,8,15,0.92)"
            : "rgba(8,8,15,0.4)",
          backdropFilter: "blur(20px)",
          borderBottom: scrolled
            ? "1px solid rgba(225,6,0,0.15)"
            : "1px solid rgba(255,255,255,0.04)",
          transition: "all 0.3s ease",
        }}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <motion.div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate("/")}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="relative w-8 h-8 flex items-center justify-center">
              <div className="absolute inset-0 bg-f1red rounded-lg animate-pulse-red" />
              <Zap size={16} className="relative z-10 text-white" fill="white" />
            </div>
            <span className="font-racing text-xl tracking-wide">
              <span className="text-white">F1</span>
              <span className="text-gradient-red"> ORACLE</span>
            </span>
          </motion.div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.path}
                className={`nav-link ${location.pathname === item.path ? "active" : ""}`}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{ background: "rgba(225,6,0,0.1)", border: "1px solid rgba(225,6,0,0.2)" }}>
              <span className="w-1.5 h-1.5 rounded-full bg-f1red animate-pulse" />
              <span className="text-xs font-semibold text-f1red tracking-wider">LIVE ENGINE</span>
            </div>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden text-f1text-muted hover:text-white transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-40 pt-20"
            style={{ background: "rgba(8,8,15,0.98)", backdropFilter: "blur(20px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex flex-col items-center gap-6 py-10">
              {NAV_ITEMS.map((item, i) => (
                <motion.button
                  key={item.path}
                  className={`text-2xl font-racing tracking-wide ${
                    location.pathname === item.path ? "text-f1red" : "text-f1text-muted"
                  }`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  onClick={() => { navigate(item.path); setMobileOpen(false); }}
                >
                  {item.label}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
