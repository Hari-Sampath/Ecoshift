import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useInView, useMotionValue, useSpring } from "framer-motion";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadialBarChart, RadialBar
} from "recharts";

// ─── TOKENS ──────────────────────────────────────────────────────────────────
const C = {
  bg: "#050A06",
  surface: "#0C1410",
  card: "#111C14",
  border: "#1C2E20",
  borderBright: "#2A4430",
  green: "#22C55E",
  greenDim: "#16A34A",
  greenGlow: "rgba(34,197,94,0.15)",
  greenFaint: "rgba(34,197,94,0.06)",
  teal: "#2DD4BF",
  amber: "#F59E0B",
  red: "#EF4444",
  blue: "#60A5FA",
  text: "#F0FDF4",
  textMid: "#86EFAC",
  textDim: "#4ADE80",
  textFaint: "#166534",
  muted: "#6B7280",
};

const font = "'DM Mono', 'IBM Plex Mono', monospace";
const fontSans = "'Syne', 'DM Sans', sans-serif";

// ─── ANIMATED COUNTER ────────────────────────────────────────────────────────
function AnimCounter({ value, decimals = 0, prefix = "", suffix = "", duration = 1.5 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  useEffect(() => {
    if (!inView) return;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / (duration * 1000), 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setDisplay(ease * value);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [inView, value, duration]);
  return (
    <span ref={ref}>
      {prefix}{display.toFixed(decimals)}{suffix}
    </span>
  );
}

// ─── GLOWING DOT ─────────────────────────────────────────────────────────────
function PulseDot({ color = C.green }) {
  return (
    <span style={{ position: "relative", display: "inline-block", width: 8, height: 8 }}>
      <motion.span
        style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          background: color, opacity: 0.4
        }}
        animate={{ scale: [1, 2.5, 1], opacity: [0.4, 0, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      <span style={{
        position: "absolute", inset: 0, borderRadius: "50%",
        background: color
      }} />
    </span>
  );
}

// ─── METRIC CARD ─────────────────────────────────────────────────────────────
function MetricCard({ label, value, unit, change, color = C.green, icon, live = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ borderColor: color, y: -2 }}
      style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 12,
        padding: "20px 24px",
        transition: "border-color 0.3s",
        cursor: "default",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontSize: 11, color: C.muted, fontFamily: font, letterSpacing: "0.1em", textTransform: "uppercase" }}>
          {label}
        </span>
        {live && <PulseDot color={color} />}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, fontFamily: fontSans, color: C.text, letterSpacing: "-0.02em" }}>
        {value}
        <span style={{ fontSize: 14, color: C.muted, marginLeft: 4 }}>{unit}</span>
      </div>
      {change && (
        <div style={{ marginTop: 8, fontSize: 12, color: change > 0 ? C.green : C.red, fontFamily: font }}>
          {change > 0 ? "▲" : "▼"} {Math.abs(change)}% vs last hour
        </div>
      )}
    </motion.div>
  );
}

// ─── SECTION WRAPPER ─────────────────────────────────────────────────────────
function Section({ id, children, style = {} }) {
  return (
    <section id={id} style={{
      padding: "80px 40px",
      maxWidth: 1200,
      margin: "0 auto",
      ...style
    }}>
      {children}
    </section>
  );
}

function SectionLabel({ text }) {
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 8,
      background: C.greenFaint,
      border: `1px solid ${C.border}`,
      borderRadius: 100,
      padding: "6px 14px",
      marginBottom: 20,
    }}>
      <PulseDot />
      <span style={{ fontSize: 11, color: C.textDim, fontFamily: font, letterSpacing: "0.1em", textTransform: "uppercase" }}>{text}</span>
    </div>
  );
}

function SectionTitle({ children, sub }) {
  return (
    <div style={{ marginBottom: 48 }}>
      <h2 style={{
        fontSize: 40, fontWeight: 700, fontFamily: fontSans,
        color: C.text, letterSpacing: "-0.03em", margin: "0 0 12px"
      }}>{children}</h2>
      {sub && <p style={{ fontSize: 16, color: C.muted, maxWidth: 560, margin: 0, lineHeight: 1.7 }}>{sub}</p>}
    </div>
  );
}

// ─── ENERGY CHART DATA ────────────────────────────────────────────────────────
const energyData = Array.from({ length: 24 }, (_, i) => ({
  hour: `${i}:00`,
  traditional: 85 + Math.sin(i * 0.4) * 12 + Math.random() * 6,
  ecoshift: 38 + Math.sin(i * 0.4) * 8 + Math.random() * 5,
  renewable: 40 + Math.cos(i * 0.3) * 25 + Math.random() * 10,
}));

// ─── LIVE METRICS UPDATER ─────────────────────────────────────────────────────
function useLiveValue(base, variance = 0.03, interval = 2000) {
  const [val, setVal] = useState(base);
  useEffect(() => {
    const t = setInterval(() => {
      setVal(v => +(v + (Math.random() - 0.5) * base * variance).toFixed(1));
    }, interval);
    return () => clearInterval(t);
  }, [base, variance, interval]);
  return val;
}

// ─── NAVBAR ───────────────────────────────────────────────────────────────────
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const navLinks = ["Control Center", "Simulation", "Server Grid", "Global Map", "Impact", "Architecture"];
  const ids = ["control", "simulation", "servers", "map", "impact", "architecture"];

  return (
    <motion.nav
      style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        padding: "0 40px",
        background: scrolled ? "rgba(5,10,6,0.92)" : "transparent",
        backdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: scrolled ? `1px solid ${C.border}` : "1px solid transparent",
        transition: "all 0.3s",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        height: 64,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{
          width: 28, height: 28, borderRadius: 6,
          background: `linear-gradient(135deg, ${C.green}, ${C.teal})`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <span style={{ color: "#000", fontSize: 12, fontWeight: 800 }}>E</span>
        </div>
        <span style={{ fontFamily: fontSans, fontWeight: 700, fontSize: 16, color: C.text }}>EcoShift AI</span>
        <span style={{
          marginLeft: 8, fontSize: 10, fontFamily: font,
          background: C.greenFaint, border: `1px solid ${C.border}`,
          borderRadius: 100, padding: "2px 8px", color: C.textDim
        }}>v2.4.1</span>
      </div>

      <div style={{ display: "flex", gap: 4 }}>
        {navLinks.map((l, i) => (
          <a key={l} href={`#${ids[i]}`} style={{
            padding: "6px 12px", borderRadius: 6,
            fontSize: 12, fontFamily: font, color: C.muted,
            textDecoration: "none",
            transition: "all 0.2s",
          }}
            onMouseEnter={e => { e.target.style.color = C.text; e.target.style.background = C.card; }}
            onMouseLeave={e => { e.target.style.color = C.muted; e.target.style.background = "transparent"; }}
          >
            {l}
          </a>
        ))}
      </div>

      <button style={{
        background: C.green, color: "#000",
        border: "none", borderRadius: 8,
        padding: "8px 16px", fontSize: 12,
        fontFamily: font, fontWeight: 700,
        cursor: "pointer", letterSpacing: "0.05em",
      }}>
        LIVE DEMO
      </button>
    </motion.nav>
  );
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
function Hero({ onLaunch }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(v => v + 1), 50);
    return () => clearInterval(t);
  }, []);

  return (
    <section style={{
      minHeight: "100vh",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "80px 40px",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Animated grid background */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: `
          linear-gradient(${C.border} 1px, transparent 1px),
          linear-gradient(90deg, ${C.border} 1px, transparent 1px)
        `,
        backgroundSize: "60px 60px",
        opacity: 0.4,
      }} />

      {/* Radial glow */}
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        width: 800, height: 600,
        background: `radial-gradient(ellipse, ${C.greenGlow} 0%, transparent 70%)`,
        pointerEvents: "none",
      }} />

      {/* Orbiting rings */}
      {[240, 360, 480].map((r, i) => (
        <motion.div
          key={r}
          style={{
            position: "absolute", top: "50%", left: "50%",
            width: r, height: r,
            marginLeft: -r / 2, marginTop: -r / 2,
            border: `1px solid rgba(34,197,94,${0.08 - i * 0.02})`,
            borderRadius: "50%",
          }}
          animate={{ rotate: 360 * (i % 2 === 0 ? 1 : -1) }}
          transition={{ duration: 20 + i * 8, repeat: Infinity, ease: "linear" }}
        />
      ))}

      {/* Live ticker */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          display: "flex", gap: 24, marginBottom: 32,
          background: "rgba(12,20,16,0.8)",
          border: `1px solid ${C.border}`,
          borderRadius: 100, padding: "8px 20px",
          backdropFilter: "blur(10px)",
        }}
      >
        {[
          { l: "Energy Saved Today", v: (247.3 + tick * 0.001).toFixed(1), u: "MWh" },
          { l: "CO₂ Offset", v: (89.4 + tick * 0.0003).toFixed(2), u: "tons" },
          { l: "Servers Optimized", v: "1,247", u: "" },
        ].map(m => (
          <div key={m.l} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
            <PulseDot />
            <span style={{ color: C.muted, fontFamily: font }}>{m.l}</span>
            <span style={{ color: C.green, fontFamily: font, fontWeight: 700 }}>{m.v} {m.u}</span>
          </div>
        ))}
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        style={{
          fontSize: "clamp(36px, 5vw, 72px)",
          fontFamily: fontSans, fontWeight: 800,
          color: C.text, textAlign: "center",
          letterSpacing: "-0.04em", lineHeight: 1.1,
          maxWidth: 800, margin: "0 0 20px",
        }}
      >
        Optimizing AI Infrastructure for a{" "}
        <span style={{
          background: `linear-gradient(90deg, ${C.green}, ${C.teal})`,
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
        }}>
          Sustainable Future
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{
          fontSize: 18, color: C.muted,
          textAlign: "center", maxWidth: 580,
          lineHeight: 1.7, margin: "0 0 40px",
        }}
      >
        Reduce energy consumption by up to 60% using predictive workload optimization and renewable-aware scheduling.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        style={{ display: "flex", gap: 12 }}
      >
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={onLaunch}
          style={{
            background: C.green, color: "#000",
            border: "none", borderRadius: 10,
            padding: "14px 28px", fontSize: 14,
            fontFamily: font, fontWeight: 700,
            cursor: "pointer", letterSpacing: "0.05em",
            boxShadow: `0 0 30px ${C.greenGlow}`,
          }}
        >
          LAUNCH SIMULATION →
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.04, borderColor: C.green }}
          whileTap={{ scale: 0.96 }}
          onClick={() => document.getElementById("impact")?.scrollIntoView({ behavior: "smooth" })}
          style={{
            background: "transparent", color: C.text,
            border: `1px solid ${C.border}`, borderRadius: 10,
            padding: "14px 28px", fontSize: 14,
            fontFamily: font, cursor: "pointer",
            transition: "border-color 0.3s",
          }}
        >
          EXPLORE IMPACT
        </motion.button>
      </motion.div>

      {/* Scroll hint */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{
          position: "absolute", bottom: 32,
          fontSize: 11, color: C.muted, fontFamily: font,
          display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        }}
      >
        <span>SCROLL TO EXPLORE</span>
        <span style={{ fontSize: 16 }}>↓</span>
      </motion.div>
    </section>
  );
}

// ─── SECTION 1: LIVE CONTROL CENTER ──────────────────────────────────────────
function ControlCenter() {
  const servers = useLiveValue(1247, 0.01);
  const idle = useLiveValue(312, 0.02);
  const energy = useLiveValue(42.7, 0.03);
  const renewable = useLiveValue(68.4, 0.02);
  const carbon = useLiveValue(12.3, 0.03);
  const cost = useLiveValue(847, 0.02);

  return (
    <Section id="control">
      <SectionLabel text="Live Control Center" />
      <SectionTitle
        sub="Real-time monitoring across all infrastructure nodes. Every metric updates live."
      >
        Infrastructure at a Glance
      </SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 40 }}>
        <MetricCard label="Active Servers" value={servers.toFixed(0)} unit="nodes" change={2.1} live />
        <MetricCard label="Idle Servers" value={idle.toFixed(0)} unit="nodes" change={-5.3} color={C.amber} live />
        <MetricCard label="Energy Consumption" value={energy.toFixed(1)} unit="MW" change={-18.4} color={C.blue} live />
        <MetricCard label="Renewable Utilization" value={`${renewable.toFixed(1)}%`} change={4.7} live />
        <MetricCard label="Carbon Emissions" value={`${carbon.toFixed(1)}`} unit="t CO₂/h" change={-22.1} color={C.teal} live />
        <MetricCard label="Cost Per Hour" value={`$${cost.toFixed(0)}`} change={-14.8} color={C.amber} live />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
        {/* Energy Chart */}
        <div style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 12, padding: 24,
        }}>
          <div style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: C.text, fontFamily: font }}>24h Energy Comparison</span>
            <div style={{ display: "flex", gap: 16, fontSize: 11, fontFamily: font }}>
              <span style={{ color: C.red }}>■ Traditional</span>
              <span style={{ color: C.green }}>■ EcoShift AI</span>
              <span style={{ color: C.teal }}>■ Renewable %</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={energyData}>
              <defs>
                <linearGradient id="gTrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C.red} stopOpacity={0.2} />
                  <stop offset="95%" stopColor={C.red} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gEco" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C.green} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={C.green} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
              <XAxis dataKey="hour" tick={{ fill: C.muted, fontSize: 10 }} interval={5} />
              <YAxis tick={{ fill: C.muted, fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8 }}
                labelStyle={{ color: C.text }}
              />
              <Area type="monotone" dataKey="traditional" stroke={C.red} fill="url(#gTrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="ecoshift" stroke={C.green} fill="url(#gEco)" strokeWidth={2} />
              <Line type="monotone" dataKey="renewable" stroke={C.teal} strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Radial */}
        <div style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 12, padding: 24,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        }}>
          <span style={{ fontSize: 13, color: C.text, fontFamily: font, marginBottom: 8 }}>Efficiency Score</span>
          <div style={{ position: "relative" }}>
            <ResponsiveContainer width={160} height={160}>
              <RadialBarChart cx={80} cy={80} innerRadius={50} outerRadius={75} data={[{ value: 78, fill: C.green }]}>
                <RadialBar dataKey="value" background={{ fill: C.surface }} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div style={{
              position: "absolute", inset: 0,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
            }}>
              <span style={{ fontSize: 28, fontWeight: 800, fontFamily: fontSans, color: C.green }}>78</span>
              <span style={{ fontSize: 10, color: C.muted, fontFamily: font }}>/ 100</span>
            </div>
          </div>
          <span style={{ fontSize: 11, color: C.muted, fontFamily: font, marginTop: 8 }}>SUSTAINABILITY INDEX</span>

          <div style={{ marginTop: 20, width: "100%" }}>
            {[
              { l: "Power Usage", v: "1.23", u: "PUE" },
              { l: "Water Usage", v: "0.87", u: "WUE" },
              { l: "Carbon Usage", v: "0.31", u: "CUE" },
            ].map(m => (
              <div key={m.l} style={{
                display: "flex", justifyContent: "space-between",
                padding: "6px 0", borderBottom: `1px solid ${C.border}`,
                fontSize: 12,
              }}>
                <span style={{ color: C.muted, fontFamily: font }}>{m.l}</span>
                <span style={{ color: C.text, fontFamily: font }}>{m.v} <span style={{ color: C.muted }}>{m.u}</span></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

// ─── SECTION 2: WORKLOAD SIMULATION ──────────────────────────────────────────
function WorkloadSimulation({ onSimulate }) {
  const [workload, setWorkload] = useState("AI Model Training");
  const [urgency, setUrgency] = useState("Standard");
  const [region, setRegion] = useState("North America");
  const [step, setStep] = useState(0);
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);

  const workloadResults = {
    "AI Model Training": { tradEnergy: 2840, tradCarbon: 1.42, tradCost: 2840, eco: 0.42, carbonRed: 61, costSave: 58 },
    "Image Generation": { tradEnergy: 890, tradCarbon: 0.45, tradCost: 890, eco: 0.38, carbonRed: 67, costSave: 62 },
    "Data Analytics": { tradEnergy: 340, tradCarbon: 0.17, tradCost: 340, eco: 0.44, carbonRed: 58, costSave: 55 },
    "Large Language Model Inference": { tradEnergy: 1680, tradCarbon: 0.84, tradCost: 1680, eco: 0.40, carbonRed: 63, costSave: 60 },
  };

  const steps = [
    { icon: "⊙", text: "Analyzing workload signature..." },
    { icon: "◈", text: "Checking server utilization across 47 nodes..." },
    { icon: "♻", text: "Querying renewable energy availability..." },
    { icon: "✦", text: "Generating optimized execution strategy..." },
  ];

  const runSim = async () => {
    setRunning(true);
    setResults(null);
    setStep(0);
    for (let i = 0; i <= steps.length; i++) {
      await new Promise(r => setTimeout(r, 900));
      setStep(i);
    }
    const r = workloadResults[workload];
    setResults({
      ...r,
      ecoEnergy: (r.tradEnergy * (1 - r.eco)).toFixed(0),
      ecoCarbon: (r.tradCarbon * (1 - r.eco)).toFixed(3),
      ecoCost: (r.tradCost * (1 - r.eco)).toFixed(0),
      energySave: (r.eco * 100).toFixed(0),
    });
    setRunning(false);
    onSimulate?.();
  };

  const btnStyle = (active) => ({
    padding: "8px 16px",
    borderRadius: 8,
    border: active ? `1px solid ${C.green}` : `1px solid ${C.border}`,
    background: active ? C.greenFaint : "transparent",
    color: active ? C.green : C.muted,
    fontSize: 12,
    fontFamily: font,
    cursor: "pointer",
    transition: "all 0.2s",
  });

  return (
    <Section id="simulation">
      <SectionLabel text="Workload Simulation" />
      <SectionTitle
        sub="Configure your workload parameters and watch EcoShift AI optimize in real-time."
      >
        Optimize Any Workload
      </SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {/* Controls */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 32 }}>
          <div style={{ marginBottom: 28 }}>
            <p style={{ fontSize: 11, color: C.muted, fontFamily: font, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>Workload Type</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {["AI Model Training", "Image Generation", "Data Analytics", "Large Language Model Inference"].map(w => (
                <button key={w} style={btnStyle(workload === w)} onClick={() => setWorkload(w)}>{w}</button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 28 }}>
            <p style={{ fontSize: 11, color: C.muted, fontFamily: font, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>Urgency Level</p>
            <div style={{ display: "flex", gap: 8 }}>
              {["Critical", "Standard", "Flexible"].map(u => (
                <button key={u} style={btnStyle(urgency === u)} onClick={() => setUrgency(u)}>{u}</button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 32 }}>
            <p style={{ fontSize: 11, color: C.muted, fontFamily: font, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>Target Region</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {["North America", "Europe", "Asia-Pacific"].map(r => (
                <button key={r} style={btnStyle(region === r)} onClick={() => setRegion(r)}>{r}</button>
              ))}
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02, boxShadow: `0 0 40px ${C.greenGlow}` }}
            whileTap={{ scale: 0.98 }}
            onClick={runSim}
            disabled={running}
            style={{
              width: "100%", padding: "16px",
              background: running ? C.card : C.green,
              color: running ? C.muted : "#000",
              border: running ? `1px solid ${C.border}` : "none",
              borderRadius: 10, fontSize: 13,
              fontFamily: font, fontWeight: 700,
              cursor: running ? "not-allowed" : "pointer",
              letterSpacing: "0.08em",
              transition: "all 0.3s",
            }}
          >
            {running ? "OPTIMIZING..." : "OPTIMIZE WORKLOAD →"}
          </motion.button>
        </div>

        {/* Process / Results */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 32, minHeight: 380 }}>
          {!running && !results && (
            <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.muted }}>
              <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.3 }}>⚡</div>
              <p style={{ fontFamily: font, fontSize: 13, textAlign: "center" }}>Configure your workload and click Optimize Workload to begin</p>
            </div>
          )}

          {running && (
            <div>
              <p style={{ fontSize: 12, color: C.textDim, fontFamily: font, marginBottom: 24, letterSpacing: "0.1em" }}>OPTIMIZATION IN PROGRESS</p>
              {steps.map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: step > i ? 1 : step === i ? 0.7 : 0.2, x: 0 }}
                  style={{
                    display: "flex", alignItems: "center", gap: 14,
                    padding: "14px 0",
                    borderBottom: i < steps.length - 1 ? `1px solid ${C.border}` : "none",
                  }}
                >
                  <motion.span
                    animate={step === i ? { rotate: 360 } : {}}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    style={{ fontSize: 18, color: step > i ? C.green : step === i ? C.teal : C.muted }}
                  >
                    {step > i ? "✓" : s.icon}
                  </motion.span>
                  <div>
                    <p style={{ fontSize: 12, fontFamily: font, color: step >= i ? C.text : C.muted, margin: 0 }}>
                      Step {i + 1}
                    </p>
                    <p style={{ fontSize: 11, color: step >= i ? C.textDim : C.muted, margin: "2px 0 0", fontFamily: font }}>{s.text}</p>
                  </div>
                  {step === i && (
                    <motion.div
                      style={{ marginLeft: "auto", width: 60, height: 3, background: C.border, borderRadius: 2, overflow: "hidden" }}
                    >
                      <motion.div
                        animate={{ x: ["-100%", "100%"] }}
                        transition={{ duration: 0.8, repeat: Infinity }}
                        style={{ height: "100%", width: "50%", background: C.green, borderRadius: 2 }}
                      />
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </div>
          )}

          <AnimatePresence>
            {results && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <p style={{ fontSize: 11, color: C.textDim, fontFamily: font, marginBottom: 20, letterSpacing: "0.1em" }}>OPTIMIZATION COMPLETE</p>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
                  {/* Traditional */}
                  <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
                    <p style={{ fontSize: 10, color: C.red, fontFamily: font, margin: "0 0 12px", letterSpacing: "0.1em" }}>TRADITIONAL</p>
                    {[
                      { l: "Energy", v: `${results.tradEnergy} kWh` },
                      { l: "Carbon", v: `${results.tradCarbon} t CO₂` },
                      { l: "Cost", v: `$${results.tradCost}` },
                    ].map(m => (
                      <div key={m.l} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0" }}>
                        <span style={{ color: C.muted, fontFamily: font }}>{m.l}</span>
                        <span style={{ color: C.text, fontFamily: font }}>{m.v}</span>
                      </div>
                    ))}
                  </div>

                  {/* EcoShift */}
                  <div style={{
                    background: C.greenFaint,
                    border: `1px solid ${C.greenDim}`,
                    borderRadius: 8, padding: 16
                  }}>
                    <p style={{ fontSize: 10, color: C.green, fontFamily: font, margin: "0 0 12px", letterSpacing: "0.1em" }}>ECOSHIFT AI</p>
                    {[
                      { l: "Energy", v: `${results.ecoEnergy} kWh` },
                      { l: "Carbon", v: `${results.ecoCarbon} t CO₂` },
                      { l: "Cost", v: `$${results.ecoCost}` },
                    ].map(m => (
                      <div key={m.l} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0" }}>
                        <span style={{ color: C.textMid, fontFamily: font }}>{m.l}</span>
                        <span style={{ color: C.green, fontFamily: font, fontWeight: 700 }}>{m.v}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Savings */}
                <div style={{ display: "flex", gap: 12 }}>
                  {[
                    { l: "Energy Saved", v: `${results.energySave}%`, c: C.green },
                    { l: "Carbon Reduced", v: `${results.carbonRed}%`, c: C.teal },
                    { l: "Cost Saved", v: `${results.costSave}%`, c: C.amber },
                  ].map(s => (
                    <motion.div
                      key={s.l}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 300 }}
                      style={{
                        flex: 1, textAlign: "center",
                        background: C.surface, border: `1px solid ${C.border}`,
                        borderRadius: 8, padding: "12px 8px"
                      }}
                    >
                      <div style={{ fontSize: 22, fontWeight: 800, fontFamily: fontSans, color: s.c }}>{s.v}</div>
                      <div style={{ fontSize: 9, color: C.muted, fontFamily: font, letterSpacing: "0.08em", marginTop: 4 }}>{s.l}</div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Section>
  );
}

// ─── SECTION 3: SERVER HIBERNATION ────────────────────────────────────────────
function ServerGrid() {
  const [optimized, setOptimized] = useState(false);
  const [animating, setAnimating] = useState(false);

  const totalServers = 30;
  const initialIdle = [3, 5, 8, 11, 14, 17, 20, 22, 25, 28, 29];
  const toHibernate = [3, 5, 8, 11, 14, 17, 20, 22, 25, 28, 29, 1, 7, 13];

  const getState = (i) => {
    if (optimized && toHibernate.includes(i)) return "hibernate";
    if (initialIdle.includes(i)) return "idle";
    return "active";
  };

  const runOpt = async () => {
    setAnimating(true);
    await new Promise(r => setTimeout(r, 1200));
    setOptimized(true);
    setAnimating(false);
  };

  const colors = {
    active: C.green,
    idle: C.amber,
    hibernate: C.border,
  };

  const hibernated = optimized ? toHibernate.length : 0;
  const savedPct = ((hibernated / totalServers) * 100 * 0.6).toFixed(0);

  return (
    <Section id="servers">
      <SectionLabel text="Server Hibernation" />
      <SectionTitle
        sub="Visual representation of EcoShift AI hibernating idle server clusters in real time."
      >
        Intelligent Server Management
      </SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 32 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <span style={{ fontFamily: font, fontSize: 13, color: C.text }}>Server Cluster — Node Group A</span>
            <div style={{ display: "flex", gap: 16, fontSize: 11, fontFamily: font }}>
              <span style={{ color: C.green }}>● Active</span>
              <span style={{ color: C.amber }}>● Idle</span>
              <span style={{ color: C.muted }}>● Hibernated</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8, marginBottom: 24 }}>
            {Array.from({ length: totalServers }, (_, i) => {
              const state = getState(i);
              return (
                <motion.div
                  key={i}
                  animate={{
                    backgroundColor: colors[state],
                    opacity: state === "hibernate" ? 0.2 : 1,
                    scale: animating && toHibernate.includes(i) ? [1, 1.2, 0.8, 1] : 1,
                  }}
                  transition={{ duration: 0.6, delay: animating ? i * 0.03 : 0 }}
                  style={{
                    height: 44, borderRadius: 6,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 10, fontFamily: font, color: "#000",
                    fontWeight: 700, cursor: "default",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </motion.div>
              );
            })}
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={optimized ? () => setOptimized(false) : runOpt}
            disabled={animating}
            style={{
              width: "100%", padding: "14px",
              background: optimized ? C.surface : C.green,
              color: optimized ? C.text : "#000",
              border: optimized ? `1px solid ${C.border}` : "none",
              borderRadius: 8, fontSize: 12,
              fontFamily: font, fontWeight: 700,
              cursor: animating ? "not-allowed" : "pointer",
              letterSpacing: "0.08em",
            }}
          >
            {animating ? "OPTIMIZING CLUSTER..." : optimized ? "RESTORE ALL SERVERS" : "RUN OPTIMIZATION →"}
          </motion.button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[
            { l: "Servers Hibernated", v: hibernated, u: "/ " + totalServers, c: C.teal },
            { l: "Energy Reduction", v: `${savedPct}%`, c: C.green },
            { l: "CO₂ Avoided", v: optimized ? "8.4 t/hr" : "0 t/hr", c: C.green },
            { l: "Cost Savings", v: optimized ? "$312/hr" : "$0/hr", c: C.amber },
          ].map(m => (
            <motion.div
              key={m.l}
              animate={{ borderColor: optimized ? m.c : C.border }}
              style={{
                background: C.card,
                border: `1px solid ${C.border}`,
                borderRadius: 12, padding: 24,
                transition: "border-color 0.4s",
              }}
            >
              <p style={{ fontSize: 11, color: C.muted, fontFamily: font, margin: "0 0 8px", letterSpacing: "0.1em", textTransform: "uppercase" }}>{m.l}</p>
              <motion.p
                key={m.v}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ fontSize: 32, fontWeight: 800, fontFamily: fontSans, color: m.c, margin: 0, letterSpacing: "-0.03em" }}
              >
                {m.v}
                {m.u && <span style={{ fontSize: 14, color: C.muted, marginLeft: 4 }}>{m.u}</span>}
              </motion.p>
            </motion.div>
          ))}
        </div>
      </div>
    </Section>
  );
}

// ─── SECTION 4: GLOBAL RENEWABLE MAP ─────────────────────────────────────────
function GlobalMap() {
  const [selected, setSelected] = useState(null);
  const [routed, setRouted] = useState(false);
  const [routing, setRouting] = useState(false);

  const regions = [
    { id: "na", label: "North America", x: 200, y: 160, renewable: 62, servers: 480, load: 71, color: C.amber },
    { id: "eu", label: "Europe", x: 480, y: 130, renewable: 78, servers: 320, load: 58, color: C.green },
    { id: "ap", label: "Asia-Pacific", x: 730, y: 200, renewable: 82, servers: 560, load: 45, color: C.teal },
    { id: "sa", label: "S. America", x: 270, y: 280, renewable: 71, servers: 140, load: 38, color: C.green },
  ];

  const handleRoute = async () => {
    if (!selected) return;
    setRouting(true);
    await new Promise(r => setTimeout(r, 1500));
    setRouted(true);
    setRouting(false);
  };

  const best = regions.reduce((a, b) => a.renewable > b.renewable ? a : b);

  return (
    <Section id="map">
      <SectionLabel text="Global Renewable Routing" />
      <SectionTitle
        sub="Route workloads to regions with maximum renewable energy availability for zero-carbon execution."
      >
        Renewable-Aware Scheduling
      </SectionTitle>

      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden" }}>
        {/* Map SVG */}
        <svg viewBox="0 0 960 380" style={{ width: "100%", display: "block" }}>
          <rect width="960" height="380" fill={C.surface} />
          {/* Simple continent shapes */}
          {/* N America */}
          <ellipse cx="200" cy="170" rx="130" ry="90" fill={C.border} opacity="0.5" />
          {/* S America */}
          <ellipse cx="270" cy="290" rx="65" ry="85" fill={C.border} opacity="0.5" />
          {/* Europe */}
          <ellipse cx="480" cy="145" rx="70" ry="55" fill={C.border} opacity="0.5" />
          {/* Africa */}
          <ellipse cx="490" cy="255" rx="65" ry="90" fill={C.border} opacity="0.5" />
          {/* Asia */}
          <ellipse cx="720" cy="155" rx="175" ry="95" fill={C.border} opacity="0.5" />
          {/* Oceania */}
          <ellipse cx="790" cy="295" rx="65" ry="40" fill={C.border} opacity="0.5" />

          {/* Grid lines */}
          {[1, 2, 3, 4].map(i => (
            <line key={i} x1={i * 192} y1={0} x2={i * 192} y2={380} stroke={C.border} strokeDasharray="3 3" opacity="0.3" />
          ))}
          {[1, 2].map(i => (
            <line key={i} x1={0} y1={i * 126} x2={960} y2={i * 126} stroke={C.border} strokeDasharray="3 3" opacity="0.3" />
          ))}

          {/* Routing line */}
          {routed && selected && selected !== best.id && (
            <motion.line
              x1={regions.find(r => r.id === selected)?.x}
              y1={regions.find(r => r.id === selected)?.y}
              x2={best.x}
              y2={best.y}
              stroke={C.green}
              strokeWidth={2}
              strokeDasharray="8 4"
              opacity={0.8}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.8 }}
            />
          )}

          {/* Region nodes */}
          {regions.map(r => (
            <g key={r.id} onClick={() => setSelected(r.id)} style={{ cursor: "pointer" }}>
              <motion.circle
                cx={r.x} cy={r.y} r={selected === r.id ? 24 : 18}
                fill={selected === r.id ? r.color : C.surface}
                stroke={r.color}
                strokeWidth={selected === r.id ? 2 : 1}
                animate={{ r: selected === r.id ? 24 : 18 }}
              />
              {r.id === best.id && (
                <motion.circle
                  cx={r.x} cy={r.y} r={32}
                  fill="none"
                  stroke={C.green}
                  strokeWidth={1}
                  opacity={0.4}
                  animate={{ r: [28, 36, 28], opacity: [0.4, 0, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              )}
              <text x={r.x} y={r.y} textAnchor="middle" dominantBaseline="middle"
                fill={selected === r.id ? "#000" : r.color} fontSize={10} fontFamily="monospace" fontWeight={700}>
                {r.renewable}%
              </text>
              <text x={r.x} y={r.y + 34} textAnchor="middle"
                fill={C.muted} fontSize={10} fontFamily="monospace">
                {r.label}
              </text>
            </g>
          ))}

          {/* Legend */}
          <text x={20} y={360} fill={C.muted} fontSize={10} fontFamily="monospace">
            ● Node size = renewable % availability
          </text>
          <text x={480} y={360} fill={C.green} fontSize={10} fontFamily="monospace" textAnchor="middle">
            ★ OPTIMAL: {best.label} ({best.renewable}% renewable)
          </text>
        </svg>

        {/* Controls */}
        <div style={{
          padding: 24, borderTop: `1px solid ${C.border}`,
          display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap"
        }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 11, color: C.muted, fontFamily: font, margin: "0 0 8px", letterSpacing: "0.08em" }}>SELECT SOURCE REGION</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {regions.map(r => (
                <button
                  key={r.id}
                  onClick={() => { setSelected(r.id); setRouted(false); }}
                  style={{
                    padding: "6px 14px", borderRadius: 8,
                    border: selected === r.id ? `1px solid ${r.color}` : `1px solid ${C.border}`,
                    background: selected === r.id ? C.greenFaint : "transparent",
                    color: selected === r.id ? r.color : C.muted,
                    fontSize: 11, fontFamily: font, cursor: "pointer",
                  }}
                >
                  {r.label} — {r.renewable}%
                </button>
              ))}
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleRoute}
            disabled={!selected || routing}
            style={{
              padding: "12px 24px",
              background: selected ? C.green : C.surface,
              color: selected ? "#000" : C.muted,
              border: "none", borderRadius: 8,
              fontSize: 12, fontFamily: font, fontWeight: 700,
              cursor: selected ? "pointer" : "not-allowed",
              letterSpacing: "0.06em", whiteSpace: "nowrap",
            }}
          >
            {routing ? "ROUTING..." : "ROUTE TO OPTIMAL →"}
          </motion.button>
        </div>

        <AnimatePresence>
          {routed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              style={{
                background: C.greenFaint,
                borderTop: `1px solid ${C.greenDim}`,
                padding: "16px 24px",
                fontSize: 13, fontFamily: font, color: C.green,
              }}
            >
              ✓ Workload moved to <strong>{best.label}</strong> — {best.renewable}% renewable availability. Estimated carbon reduction: 71%. Cost saving: $234/hr.
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Section>
  );
}

// ─── SECTION 5: IMPACT DASHBOARD ──────────────────────────────────────────────
function ImpactDashboard() {
  const barData = [
    { month: "Jan", energy: 210, co2: 84 },
    { month: "Feb", energy: 240, co2: 96 },
    { month: "Mar", energy: 280, co2: 112 },
    { month: "Apr", energy: 260, co2: 104 },
    { month: "May", energy: 320, co2: 128 },
    { month: "Jun", energy: 380, co2: 152 },
  ];

  return (
    <Section id="impact" style={{ background: `linear-gradient(180deg, ${C.bg} 0%, ${C.surface} 100%)` }}>
      <SectionLabel text="Sustainability Impact" />
      <SectionTitle
        sub="Cumulative impact across all EcoShift AI deployments globally. Updated in real time."
      >
        Our Impact on the Planet
      </SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginBottom: 40 }}>
        {[
          { l: "Annual Energy Saved", v: 2.47, d: 2, u: "TWh", sub: "Terrawatt-hours" },
          { l: "CO₂ Reduction", v: 892, d: 0, u: "kt", sub: "Kilotonnes" },
          { l: "Money Saved", v: 284, d: 0, u: "M$", sub: "Million USD" },
          { l: "Trees Equivalent", v: 14.2, d: 1, u: "M", sub: "Million trees" },
          { l: "Homes Powered", v: 410, d: 0, u: "K", sub: "Thousand homes" },
        ].map(m => (
          <motion.div
            key={m.l}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            whileHover={{ borderColor: C.green, y: -4 }}
            style={{
              background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 12, padding: "24px 20px",
              textAlign: "center", transition: "all 0.3s",
            }}
          >
            <div style={{
              fontSize: 32, fontWeight: 800, fontFamily: fontSans,
              color: C.green, letterSpacing: "-0.03em"
            }}>
              <AnimCounter value={m.v} decimals={m.d} />
              <span style={{ fontSize: 16, color: C.textDim, marginLeft: 2 }}>{m.u}</span>
            </div>
            <p style={{ fontSize: 10, color: C.muted, fontFamily: font, margin: "6px 0 0", letterSpacing: "0.06em", textTransform: "uppercase" }}>{m.l}</p>
          </motion.div>
        ))}
      </div>

      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <span style={{ fontFamily: font, fontSize: 13, color: C.text }}>Monthly Savings — Energy (MWh) vs CO₂ (tonnes)</span>
          <div style={{ display: "flex", gap: 16, fontSize: 11, fontFamily: font }}>
            <span style={{ color: C.green }}>■ Energy Saved (MWh)</span>
            <span style={{ color: C.teal }}>■ CO₂ Reduced (t)</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={barData} barGap={4}>
            <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8 }}
              labelStyle={{ color: C.text }}
            />
            <Bar dataKey="energy" fill={C.green} radius={[4, 4, 0, 0]} />
            <Bar dataKey="co2" fill={C.teal} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Section>
  );
}

// ─── SECTION 6: ARCHITECTURE ──────────────────────────────────────────────────
function Architecture() {
  const [active, setActive] = useState(null);
  const nodes = [
    { id: 0, label: "User Request", icon: "⊙", desc: "Incoming workload specification from enterprise clients. Includes job type, urgency, SLAs, and region preferences.", x: 120, y: 60 },
    { id: 1, label: "AI Prediction Engine", icon: "◈", desc: "LSTM-based model predicts idle periods, forecasts workload duration, and estimates energy cost 4 hours ahead.", x: 120, y: 160 },
    { id: 2, label: "Workload Optimizer", icon: "⬡", desc: "Multi-objective optimization balancing execution time, energy cost, carbon intensity, and monetary cost.", x: 120, y: 260 },
    { id: 3, label: "Renewable Energy Analyzer", icon: "♻", desc: "Real-time carbon intensity data from 47 regional grids. Routes workloads to green regions automatically.", x: 120, y: 360 },
    { id: 4, label: "Server Management System", icon: "⬛", desc: "Orchestrates live hibernation, wake sequences, and load balancing across physical and cloud nodes.", x: 120, y: 460 },
    { id: 5, label: "Optimized Execution", icon: "✦", desc: "Workload executes with full audit trail: energy used, carbon emitted, renewable percentage, and cost breakdown.", x: 120, y: 560 },
  ];

  return (
    <Section id="architecture">
      <SectionLabel text="How It Works" />
      <SectionTitle sub="EcoShift AI's six-stage pipeline transforms every workload into an optimized, sustainable execution.">
        The Optimization Pipeline
      </SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 32 }}>
        <div style={{ position: "relative" }}>
          {/* Vertical line */}
          <div style={{
            position: "absolute", left: 24, top: 48, bottom: 48,
            width: 1, background: `linear-gradient(180deg, transparent, ${C.green}, transparent)`,
          }} />

          {nodes.map((n, i) => (
            <motion.div
              key={n.id}
              onClick={() => setActive(active === n.id ? null : n.id)}
              whileHover={{ x: 4 }}
              style={{
                display: "flex", alignItems: "center", gap: 16,
                padding: "14px 16px 14px 0",
                cursor: "pointer",
                position: "relative",
              }}
            >
              <motion.div
                animate={{
                  background: active === n.id ? C.green : C.card,
                  borderColor: active === n.id ? C.green : C.border,
                }}
                style={{
                  width: 48, height: 48, borderRadius: "50%",
                  border: `1px solid ${C.border}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 20, flexShrink: 0, zIndex: 1,
                  transition: "all 0.3s",
                }}
              >
                <span style={{ color: active === n.id ? "#000" : C.green }}>{n.icon}</span>
              </motion.div>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontFamily: font, color: active === n.id ? C.text : C.muted, transition: "color 0.2s" }}>{n.label}</p>
                {i < nodes.length - 1 && <p style={{ margin: "2px 0 0", fontSize: 10, color: C.border, fontFamily: font }}>↓</p>}
              </div>
            </motion.div>
          ))}
        </div>

        <div style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 12, padding: 32,
          minHeight: 300,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <AnimatePresence mode="wait">
            {active !== null ? (
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div style={{ fontSize: 48, marginBottom: 16 }}>{nodes[active].icon}</div>
                <h3 style={{ fontFamily: fontSans, fontSize: 24, color: C.text, margin: "0 0 16px", letterSpacing: "-0.02em" }}>
                  {nodes[active].label}
                </h3>
                <p style={{ fontFamily: font, fontSize: 14, color: C.muted, lineHeight: 1.8, maxWidth: 420 }}>
                  {nodes[active].desc}
                </p>
                <div style={{
                  marginTop: 24, display: "inline-block",
                  background: C.greenFaint, border: `1px solid ${C.border}`,
                  borderRadius: 8, padding: "8px 16px",
                  fontSize: 11, fontFamily: font, color: C.textDim
                }}>
                  Stage {active + 1} of {nodes.length}
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ textAlign: "center", color: C.muted }}
              >
                <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.3 }}>◈</div>
                <p style={{ fontFamily: font, fontSize: 13 }}>Click any stage to explore</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Section>
  );
}

// ─── SECTION 7: BEFORE VS AFTER ───────────────────────────────────────────────
function BeforeAfter() {
  const [inView, setInView] = useState(false);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  useEffect(() => { if (isInView) setInView(true); }, [isInView]);

  const metrics = [
    { label: "Energy Usage", before: 100, after: 42, unit: "kWh/req" },
    { label: "Carbon Emissions", before: 100, after: 38, unit: "gCO₂/req" },
    { label: "Operating Cost", before: 100, after: 44, unit: "$/1K reqs" },
    { label: "Server Utilization", before: 45, after: 87, unit: "% used" },
  ];

  return (
    <Section ref={ref}>
      <SectionLabel text="Before vs After" />
      <SectionTitle sub="The EcoShift AI transformation — same workloads, radically different outcomes.">
        The Transformation
      </SectionTitle>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2, borderRadius: 12, overflow: "hidden", border: `1px solid ${C.border}` }}>
        {/* Before */}
        <div style={{ background: C.surface, padding: 40 }}>
          <div style={{ marginBottom: 32 }}>
            <span style={{
              display: "inline-block", padding: "4px 12px",
              background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: 100, fontSize: 10, fontFamily: font,
              color: C.red, letterSpacing: "0.1em", marginBottom: 12
            }}>BEFORE</span>
            <h3 style={{ fontFamily: fontSans, fontSize: 22, color: C.text, margin: 0 }}>Traditional Data Centre</h3>
          </div>

          {metrics.map((m, i) => (
            <div key={m.label} style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontFamily: font, color: C.muted }}>{m.label}</span>
                <span style={{ fontSize: 12, fontFamily: font, color: C.red }}>
                  {m.label === "Server Utilization" ? m.before : m.before} {m.unit}
                </span>
              </div>
              <div style={{ height: 6, background: C.border, borderRadius: 3, overflow: "hidden" }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: inView ? `${m.before}%` : "0%" }}
                  transition={{ duration: 1.2, delay: i * 0.1 }}
                  style={{ height: "100%", background: C.red, borderRadius: 3 }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* After */}
        <div style={{ background: C.greenFaint, padding: 40, borderLeft: `1px solid ${C.border}` }}>
          <div style={{ marginBottom: 32 }}>
            <span style={{
              display: "inline-block", padding: "4px 12px",
              background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
              borderRadius: 100, fontSize: 10, fontFamily: font,
              color: C.green, letterSpacing: "0.1em", marginBottom: 12
            }}>AFTER</span>
            <h3 style={{ fontFamily: fontSans, fontSize: 22, color: C.text, margin: 0 }}>EcoShift AI</h3>
          </div>

          {metrics.map((m, i) => {
            const val = m.label === "Server Utilization" ? m.after : m.after;
            const barColor = m.label === "Server Utilization" ? C.teal : C.green;
            return (
              <div key={m.label} style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontFamily: font, color: C.textMid }}>{m.label}</span>
                  <span style={{ fontSize: 12, fontFamily: font, color: barColor }}>{val} {m.unit}</span>
                </div>
                <div style={{ height: 6, background: C.border, borderRadius: 3, overflow: "hidden" }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: inView ? `${val}%` : "0%" }}
                    transition={{ duration: 1.2, delay: i * 0.1 + 0.3 }}
                    style={{ height: "100%", background: barColor, borderRadius: 3 }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

// ─── SECTION 8: ROADMAP ────────────────────────────────────────────────────────
function Roadmap() {
  const milestones = [
    { year: "2025", title: "Predictive Hibernation", desc: "ML-based idle prediction across 50,000+ servers. 40% energy reduction achieved.", done: true },
    { year: "2026", title: "Carbon-Aware Scheduling", desc: "Real-time grid carbon intensity routing to 47 regional energy markets.", done: true },
    { year: "2027", title: "Smart Grid Integration", desc: "Direct API integration with national grid operators for demand-response scheduling.", done: false },
    { year: "2028", title: "Autonomous Green Data Centres", desc: "Fully self-managing, zero-carbon AI infrastructure with no human intervention required.", done: false },
  ];

  return (
    <Section>
      <SectionLabel text="Roadmap" />
      <SectionTitle sub="EcoShift AI's journey toward fully autonomous, zero-carbon AI infrastructure.">
        What's Next
      </SectionTitle>

      <div style={{ position: "relative" }}>
        {/* Timeline line */}
        <div style={{
          position: "absolute", left: 72, top: 40, bottom: 40,
          width: 1, background: `linear-gradient(180deg, ${C.green}, ${C.teal}, ${C.border})`,
        }} />

        {milestones.map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{ delay: i * 0.1 }}
            style={{
              display: "flex", gap: 32,
              marginBottom: i < milestones.length - 1 ? 32 : 0,
            }}
          >
            {/* Year + dot */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, width: 80 }}>
              <span style={{
                fontSize: 12, fontFamily: font, fontWeight: 700,
                color: m.done ? C.green : C.muted
              }}>{m.year}</span>
              <motion.div
                whileHover={{ scale: 1.2 }}
                style={{
                  width: 16, height: 16, borderRadius: "50%",
                  background: m.done ? C.green : C.surface,
                  border: `2px solid ${m.done ? C.green : C.border}`,
                  marginTop: 6, flexShrink: 0, zIndex: 1,
                }}
              />
            </div>

            <motion.div
              whileHover={{ borderColor: m.done ? C.green : C.border, y: -2 }}
              style={{
                flex: 1, background: C.card,
                border: `1px solid ${m.done ? C.border : C.border}`,
                borderRadius: 12, padding: "20px 24px",
                transition: "all 0.3s",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                <h3 style={{ fontFamily: fontSans, fontSize: 18, color: C.text, margin: 0, letterSpacing: "-0.01em" }}>
                  {m.title}
                </h3>
                <span style={{
                  fontSize: 9, fontFamily: font,
                  padding: "3px 8px", borderRadius: 100,
                  background: m.done ? "rgba(34,197,94,0.1)" : "rgba(107,114,128,0.1)",
                  color: m.done ? C.green : C.muted,
                  border: `1px solid ${m.done ? "rgba(34,197,94,0.3)" : C.border}`,
                  letterSpacing: "0.08em",
                }}>
                  {m.done ? "IN PROGRESS" : "PLANNED"}
                </span>
              </div>
              <p style={{ fontFamily: font, fontSize: 13, color: C.muted, margin: 0, lineHeight: 1.7 }}>{m.desc}</p>
            </motion.div>
          </motion.div>
        ))}
      </div>
    </Section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer style={{
      borderTop: `1px solid ${C.border}`,
      padding: "40px",
      textAlign: "center",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 12 }}>
        <div style={{
          width: 24, height: 24, borderRadius: 5,
          background: `linear-gradient(135deg, ${C.green}, ${C.teal})`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <span style={{ color: "#000", fontSize: 10, fontWeight: 800 }}>E</span>
        </div>
        <span style={{ fontFamily: fontSans, fontWeight: 700, color: C.text }}>EcoShift AI</span>
      </div>
      <p style={{ fontFamily: font, fontSize: 11, color: C.muted, letterSpacing: "0.06em" }}>
        DESIGN THINKING PROJECT · MAHINDRA UNIVERSITY · 2025
      </p>
      <p style={{ fontFamily: font, fontSize: 10, color: C.textFaint, marginTop: 8 }}>
        All metrics are simulated for demonstration purposes.
      </p>
    </footer>
  );
}

// ─── LAUNCH MODAL ─────────────────────────────────────────────────────────────
function LaunchModal({ onClose }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setInterval(() => {
      setProgress(p => {
        if (p >= 100) { setDone(true); clearInterval(t); return 100; }
        return p + 2;
      });
    }, 30);
    return () => clearInterval(t);
  }, []);

  const lines = [
    "Connecting to infrastructure nodes...",
    "Loading renewable energy data feeds...",
    "Initializing ML prediction engine...",
    "Calibrating carbon intensity models...",
    "Establishing secure telemetry channels...",
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(0,0,0,0.92)", backdropFilter: "blur(8px)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
      onClick={done ? onClose : undefined}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 16, padding: "48px 56px",
          width: 480, textAlign: "center",
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ marginBottom: 32 }}>
          <motion.div
            animate={{ rotate: done ? 0 : 360 }}
            transition={{ duration: 2, repeat: done ? 0 : Infinity, ease: "linear" }}
            style={{
              width: 56, height: 56, borderRadius: "50%",
              border: `2px solid ${C.border}`,
              borderTopColor: C.green,
              margin: "0 auto 20px",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            {done && <span style={{ color: C.green, fontSize: 24 }}>✓</span>}
          </motion.div>

          <h2 style={{ fontFamily: fontSans, fontSize: 22, color: C.text, margin: "0 0 8px" }}>
            {done ? "System Ready" : "Initializing EcoShift AI"}
          </h2>
          <p style={{ fontFamily: font, fontSize: 12, color: C.muted, margin: 0 }}>
            {done ? "All systems operational." : "Connecting to live infrastructure..."}
          </p>
        </div>

        <div style={{ height: 4, background: C.border, borderRadius: 2, marginBottom: 24, overflow: "hidden" }}>
          <motion.div
            animate={{ width: `${progress}%` }}
            style={{ height: "100%", background: C.green, borderRadius: 2 }}
          />
        </div>

        <div style={{ textAlign: "left", marginBottom: 28 }}>
          {lines.map((l, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "6px 0",
              opacity: progress > i * 20 ? 1 : 0.2,
              transition: "opacity 0.3s",
            }}>
              <span style={{ color: progress > i * 20 + 20 ? C.green : C.teal, fontSize: 12 }}>
                {progress > i * 20 + 20 ? "✓" : "·"}
              </span>
              <span style={{ fontFamily: font, fontSize: 11, color: C.muted }}>{l}</span>
            </div>
          ))}
        </div>

        {done && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              onClose();
              setTimeout(() => document.getElementById("control")?.scrollIntoView({ behavior: "smooth" }), 100);
            }}
            style={{
              width: "100%", padding: 14,
              background: C.green, color: "#000",
              border: "none", borderRadius: 10,
              fontSize: 13, fontFamily: font, fontWeight: 700,
              cursor: "pointer", letterSpacing: "0.06em",
            }}
          >
            ENTER DASHBOARD →
          </motion.button>
        )}
      </motion.div>
    </motion.div>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function EcoShiftAI() {
  const [showModal, setShowModal] = useState(false);

  return (
    <div style={{
      background: C.bg, minHeight: "100vh", color: C.text,
      fontFamily: fontSans,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=DM+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: ${C.bg}; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 2px; }
        a { color: inherit; }
      `}</style>

      <Navbar />

      <AnimatePresence>
        {showModal && <LaunchModal onClose={() => setShowModal(false)} />}
      </AnimatePresence>

      <Hero onLaunch={() => setShowModal(true)} />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <ControlCenter />

        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)`, margin: "0 40px" }} />

        <WorkloadSimulation onSimulate={() => {}} />

        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)`, margin: "0 40px" }} />

        <ServerGrid />

        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)`, margin: "0 40px" }} />

        <GlobalMap />

        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)`, margin: "0 40px" }} />

        <ImpactDashboard />

        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)`, margin: "0 40px" }} />

        <Architecture />

        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)`, margin: "0 40px" }} />

        <BeforeAfter />

        <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)`, margin: "0 40px" }} />

        <Roadmap />

        <Footer />
      </motion.div>
    </div>
  );
}
