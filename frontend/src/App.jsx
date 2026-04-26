import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import Drivers from "./pages/Drivers";
import Seasons from "./pages/Seasons";
import Circuits from "./pages/Circuits";
import Simulator from "./pages/Simulator";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/"          element={<Dashboard />} />
        <Route path="/predict"   element={<Predict />} />
        <Route path="/drivers"   element={<Drivers />} />
        <Route path="/seasons"   element={<Seasons />} />
        <Route path="/circuits"  element={<Circuits />} />
        <Route path="/simulator" element={<Simulator />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {/* Atmospheric Background */}
      <div className="app-bg" />
      <div className="app-grid" />

      <Navbar />
      <AnimatedRoutes />

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "rgba(13,13,26,0.95)",
            color: "#f0f0f0",
            border: "1px solid rgba(225,6,0,0.2)",
            borderRadius: "10px",
            backdropFilter: "blur(12px)",
            fontSize: "13px",
          },
        }}
      />
    </BrowserRouter>
  );
}
