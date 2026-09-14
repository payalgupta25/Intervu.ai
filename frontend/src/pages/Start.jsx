import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Terminal } from "lucide-react";
/* ─── DESIGN TOKENS ────────────────────────────────────────────────────────
Palette
--void       #06060A   page canvas
--deep       #0D0D14   card bg
   --surface    #121218   elevated surface
   --rim        #1E1E2E   borders
   --rim-bright #2E2E48   hover borders
   --ink        #E8E8F0   primary text
   --ink-dim    #8888A8   secondary text
   --ink-ghost  #444460   muted text
   --violet     #7C3AED   primary accent
   --violet-glow #9D5FFF  glow / lighter violet
   --violet-dim  #3D1D7A  deep violet bg
   --cyan       #06B6D4   secondary accent
   --cyan-dim   #0E4A5A   deep cyan bg
   Signature element: live AI terminal that types interview questions
   on the hero as if the interviewer is already watching you.
   ──────────────────────────────────────────────────────────────────────────── */

   const TYPED_QUESTIONS = [
       "Tell me about your Payment Gateway project.",
       "Why did you choose JWT over session-based auth?",
       "How would this system handle 10x traffic?",
  "Walk me through your Redis caching strategy.",
  "What trade-offs did you make in your API design?",
  "Explain the authentication flow in authController.js.",
  "How would you redesign this architecture for scale?",
];

function useTypewriter(strings, speed = 45, pause = 2200) {
    const [display, setDisplay] = useState("");
    const [cursor, setCursor] = useState(true);
    const idx = useRef(0);
  const charIdx = useRef(0);
  const deleting = useRef(false);
  const pauseRef = useRef(false);

  useEffect(() => {
      const blink = setInterval(() => setCursor((c) => !c), 530);
      return () => clearInterval(blink);
  }, []);

  useEffect(() => {
    const tick = () => {
      const word = strings[idx.current];
      if (pauseRef.current) return;
      if (!deleting.current) {
        charIdx.current++;
        setDisplay(word.slice(0, charIdx.current));
        if (charIdx.current === word.length) {
            pauseRef.current = true;
          setTimeout(() => {
            pauseRef.current = false;
            deleting.current = true;
          }, pause);
        }
      } else {
        charIdx.current--;
        setDisplay(word.slice(0, charIdx.current));
        if (charIdx.current === 0) {
            deleting.current = false;
            idx.current = (idx.current + 1) % strings.length;
        }
      }
    };
    const timer = setInterval(tick, deleting.current ? speed * 0.4 : speed);
    return () => clearInterval(timer);
  }, [strings, speed, pause]);

  return { display, cursor };
}

function useIntersection(ref, threshold = 0.15) {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setVisible(true); },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ref, threshold]);
  return visible;
}

/* ─── RESPONSIVE HELPER ─────────────────────────────────────────────────── */
function useViewport() {
  const [width, setWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1280
  );
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return {
    width,
    isMobile: width < 720,
    isTablet: width >= 720 && width < 1024,
  };
}

/* ─── PARTICLES ─────────────────────────────────────────────────────────── */
function Particles() {
    const canvasRef = useRef(null);
    useEffect(() => {
        const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;
    const pointCount = window.innerWidth < 720 ? 30 : 60;
    const pts = Array.from({ length: pointCount }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5,
    }));
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      pts.forEach((p) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(124,58,237,0.35)";
        ctx.fill();
      });
      pts.forEach((a, i) => {
        pts.slice(i + 1).forEach((b) => {
          const dx = a.x - b.x, dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(124,58,237,${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    });
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, []);
  return (
      <canvas
      ref={canvasRef}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, opacity: 0.6 }}
    />
  );
}

/* ─── GRID OVERLAY ──────────────────────────────────────────────────────── */
function GridOverlay() {
  return (
    <div style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
        backgroundImage: `linear-gradient(rgba(124,58,237,0.04) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(124,58,237,0.04) 1px, transparent 1px)`,
      backgroundSize: "60px 60px",
      maskImage: "radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%)",
    }} />
  );
}

/* ─── NAV ────────────────────────────────────────────────────────────────── */
function Nav() {
    const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <nav className="nav-bar" style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      height: "64px",
      background: scrolled ? "rgba(6,6,10,0.85)" : "transparent",
      backdropFilter: scrolled ? "blur(20px)" : "none",
      borderBottom: scrolled ? "1px solid rgba(124,58,237,0.15)" : "none",
      transition: "all 0.4s ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Terminal size={16} className="text-emerald-400" />
            </div>
        </div>
        <span className="text-emerald-400" style={{  fontWeight: 700, fontSize: 17, letterSpacing: "-0.02em" }}>
          intervu<span className="text-emerald-400">.ai</span>
        </span>
      </div>
      <div style={{ display: "flex", gap: "12px" }}>
        <button className="nav-btn nav-btn-ghost" style={{
          background: "transparent", border: "1px solid #2E2E48",
          color: "#E8E8F0", borderRadius: 8,
          cursor: "pointer", transition: "all 0.2s",
        }}
          onClick={() => navigate("/login")}
        >Log in</button>
        <button className="nav-btn" style={{
            background: "linear-gradient(135deg, #3B82F6, #34D399)",
          border: "none", color: "#fff",
          borderRadius: 8, cursor: "pointer",
          boxShadow: "0 0 20px rgba(51,122,153,0.4)",
          transition: "all 0.2s",
        }}
        onClick={() => navigate("/signup")}
          onMouseEnter={e => { e.target.style.boxShadow = "0 0 32px rgba(124,58,237,0.7)"; e.target.style.transform = "translateY(-1px)"; }}
          onMouseLeave={e => { e.target.style.boxShadow = "0 0 20px rgba(124,58,237,0.4)"; e.target.style.transform = "translateY(0)"; }}
        >
          <span className="nav-btn-full">Get started free</span>
          <span className="nav-btn-short">Start free</span>
        </button>
      </div>
    </nav>
  );
}

/* ─── HERO TERMINAL ──────────────────────────────────────────────────────── */
function HeroTerminal() {
  const { display, cursor } = useTypewriter(TYPED_QUESTIONS);
  return (
    <div className="hero-terminal-box" style={{
      background: "#0D0D14",
      border: "1px solid #2E2E48",
      borderRadius: 14,
      overflow: "hidden",
      width: "100%",
      maxWidth: 680,
      boxShadow: "0 0 60px rgba(124,58,237,0.12), 0 0 120px rgba(6,182,212,0.06)",
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace",
    }}>
      {/* Terminal chrome */}
      <div style={{
        background: "#121218", padding: "12px 16px",
        display: "flex", alignItems: "center", gap: "8px",
        borderBottom: "1px solid #1E1E2E",
      }}>
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#FF5F57" }} />
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#FFBD2E" }} />
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#28C840" }} />
        <span className="term-chrome-label" style={{ marginLeft: "auto", color: "#444460", fontSize: 12 }}>
          intervu.ai — ai_interviewer.session
        </span>
      </div>
      {/* Terminal body */}
      <div className="hero-terminal-body" style={{ padding: "24px", minHeight: 160 }}>
        <div style={{ marginBottom: 16 }}>
          {[
            { c: "#7C3AED", t: "●  AI Interviewer connected" },
            { c: "#06B6D4", t: "→  Resume parsed: 14 skills, 6 projects detected" },
            { c: "#8888A8", t: "→  Repository: github.com/you/project-x analyzed" },
          ].map((line, i) => (
            <div key={i} style={{
              display: "flex", gap: "10px", marginBottom: 6,
              animation: `fadeSlideIn 0.5s ease ${i * 0.15}s both`,
            }}>
              <span style={{ color: line.c, fontSize: 13 }}>{line.t.split("  ")[0]}</span>
              <span style={{ color: "#8888A8", fontSize: 13 }}>{line.t.split("  ")[1]}</span>
            </div>
          ))}
        </div>
        <div style={{ borderTop: "1px solid #1E1E2E", paddingTop: 16 }}>
          <div style={{ color: "#444460", fontSize: 11, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>
            AI is asking →
          </div>
          <div style={{ color: "#E8E8F0", fontSize: 15, lineHeight: 1.6, minHeight: 52 }}>
            <span style={{ color: "#9D5FFF" }}>❝ </span>
            {display}
            <span style={{
                display: "inline-block", width: 2, height: "1em",
                background: "#7C3AED", marginLeft: 2, verticalAlign: "text-bottom",
                opacity: cursor ? 1 : 0, transition: "opacity 0.1s",
            }} />
            <span style={{ color: "#9D5FFF" }}> ❞</span>
          </div>
        </div>
        <div className="hero-terminal-status" style={{
          marginTop: 20, padding: "10px 14px",
          background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.2)",
          borderRadius: 8, display: "flex", alignItems: "center", gap: "10px",
        }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%", background: "#06B6D4",
            animation: "pulse 2s infinite",
          }} />
          <span style={{ color: "#8888A8", fontSize: 12 }}>
            Listening for your response…
          </span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {[1, 2, 3, 4, 5].map((b) => (
              <div key={b} style={{
                width: 3, background: "#7C3AED", borderRadius: 2,
                animation: `waveBar 1.2s ease-in-out ${b * 0.12}s infinite`,
              }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── FEATURE CARD ───────────────────────────────────────────────────────── */
function FeatureCard({ icon, title, description, accent, tags, delay = 0 }) {
  const ref = useRef(null);
  const visible = useIntersection(ref);
  const [hovered, setHovered] = useState(false);
  return (
    <div
    ref={ref}
    onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? "#121218" : "#0D0D14",
        border: `1px solid ${hovered ? accent + "55" : "#1E1E2E"}`,
        borderRadius: 16,
        padding: "2rem",
        transition: "all 0.35s ease",
        boxShadow: hovered ? `0 0 40px ${accent}22` : "none",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(30px)",
        transitionDelay: `${delay}ms`,
        cursor: "default",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* accent corner glow */}
      <div style={{
        position: "absolute", top: -40, right: -40,
        width: 120, height: 120,
        background: `radial-gradient(circle, ${accent}22, transparent 70%)`,
        borderRadius: "50%",
        opacity: hovered ? 1 : 0,
        transition: "opacity 0.35s",
        pointerEvents: "none",
      }} />
      <div style={{
        width: 48, height: 48, borderRadius: 12, marginBottom: "1.25rem",
        background: accent + "22", display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 22,
        border: `1px solid ${accent}44`,
      }}>{icon}</div>
      <h3 style={{
        color: "#E8E8F0", fontSize: 18, fontWeight: 700,
        margin: "0 0 0.75rem", letterSpacing: "-0.02em",
      }}>{title}</h3>
      <p style={{ color: "#8888A8", fontSize: 14, lineHeight: 1.7, margin: "0 0 1.25rem" }}>
        {description}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {tags.map((t) => (
          <span key={t} style={{
            padding: "4px 10px", borderRadius: 6, fontSize: 11,
            fontWeight: 600, letterSpacing: "0.05em",
            background: accent + "18", color: accent,
            border: `1px solid ${accent}30`,
          }}>{t}</span>
        ))}
      </div>
    </div>
  );
}

/* ─── HOW IT WORKS STEP ──────────────────────────────────────────────────── */
function Step({ num, title, desc, visible, delay }) {
  return (
    <div style={{
      display: "flex", gap: "1.5rem", alignItems: "flex-start",
      opacity: visible ? 1 : 0,
      transform: visible ? "translateX(0)" : "translateX(-20px)",
      transition: `all 0.5s ease ${delay}ms`,
    }}>
      <div style={{
        flexShrink: 0, width: 42, height: 42, borderRadius: 10,
        border: "1px solid rgba(52,211,153,0.4)",
        background: "rgba(52,211,153,0.12)",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#34D399", fontWeight: 800, fontSize: 15,
        fontFamily: "'JetBrains Mono', monospace",
      }}>{String(num).padStart(2, "0")}</div>
      <div>
        <div style={{ color: "#E8E8F0", fontWeight: 600, fontSize: 16, marginBottom: 4 }}>{title}</div>
        <div style={{ color: "#8888A8", fontSize: 14, lineHeight: 1.65 }}>{desc}</div>
      </div>
    </div>
  );
}

/* ─── FLOATING BADGE ─────────────────────────────────────────────────────── */
function FloatingBadge({ text, color, style }) {
  return (
    <div className="floating-badge" style={{
      position: "absolute",
      background: "#0D0D14",
      border: `1px solid ${color}44`,
      borderRadius: 10,
      padding: "8px 14px",
      fontSize: 12,
      color,
      fontWeight: 600,
      boxShadow: `0 4px 20px rgba(0,0,0,0.4)`,
      animation: "floatY 4s ease-in-out infinite",
      whiteSpace: "nowrap",
      ...style,
    }}>
      {text}
    </div>
  );
}

/* ─── MAIN COMPONENT ─────────────────────────────────────────────────────── */
export default function Start() {
  const howRef = useRef(null);
  const howVisible = useIntersection(howRef);
  const { isMobile } = useViewport();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        html, body {
          overflow-x: hidden;
          max-width: 100%;
        }

        body, #root {
          background: #06060A;
          color: #E8E8F0;
          font-family: 'Inter', -apple-system, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        img, svg, canvas { max-width: 100%; }

        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes heroFade {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(0.85); }
        }
        @keyframes waveBar {
          0%, 100% { height: 6px; }
          50%       { height: 20px; }
        }
        @keyframes floatY {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-10px); }
        }
        @keyframes orbitSpin {
          from { transform: rotate(0deg) translateX(110px) rotate(0deg); }
          to   { transform: rotate(360deg) translateX(110px) rotate(-360deg); }
        }
        @keyframes scanLine {
          0%   { top: 0; opacity: 0.6; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes glowPulse {
          0%, 100% { box-shadow: 0 0 40px rgba(52,122,153,0.3); }
          50%       { box-shadow: 0 0 80px rgba(52,122,153,0.6), 0 0 120px rgba(6,182,212,0.2); }
        }
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }

        .hero-text {
          animation: heroFade 0.8s ease both;
        }
        .hero-text-1 { animation-delay: 0.1s; }
        .hero-text-2 { animation-delay: 0.25s; }
        .hero-text-3 { animation-delay: 0.4s; }
        .hero-text-4 { animation-delay: 0.55s; }
        .hero-terminal { animation: heroFade 0.9s ease 0.3s both; }

        .shimmer-btn {
          background: linear-gradient(90deg, #7C3AED 0%, #5B21B6 40%, #9D5FFF 50%, #5B21B6 60%, #7C3AED 100%);
          background-size: 200% auto;
          animation: shimmer 3s linear infinite;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .shimmer-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 32px rgba(124,58,237,0.5) !important;
        }

        .scan-container {
          position: relative;
          overflow: hidden;
        }
        .scan-container::after {
          content: '';
          position: absolute;
          left: 0; right: 0; height: 2px;
          background: linear-gradient(90deg, transparent, #7C3AED, transparent);
          animation: scanLine 3s linear infinite;
        }

        /* ── RESPONSIVE LAYOUT ──────────────────────────────────────────── */

        /* Nav */
        .nav-bar { padding: 0 2.5rem; }
        .nav-btn { padding: 8px 20px; font-size: 14px; }
        .nav-btn-short { display: none; }
        @media (max-width: 640px) {
          .nav-bar { padding: 0 1.25rem; }
          .nav-btn { padding: 7px 14px; font-size: 13px; }
          .nav-btn-ghost { padding: 7px 12px; }
        }
        @media (max-width: 420px) {
          .nav-btn-full { display: none; }
          .nav-btn-short { display: inline; }
        }

        /* Hero */
        .hero-section {
          min-height: 100vh;
          display: flex;
          align-items: center;
          padding: 100px 2.5rem 80px;
          max-width: 1280px;
          margin: 0 auto;
          gap: 5rem;
        }
        .hero-left { flex: 0 0 520px; max-width: 520px; }
        .hero-right { flex: 1; position: relative; min-height: 360px; width: 100%; }

        @media (max-width: 1024px) {
          .hero-section { gap: 3rem; padding: 96px 2rem 60px; }
          .hero-left { flex: 0 0 460px; max-width: 460px; }
        }

        @media (max-width: 860px) {
          .hero-section {
            flex-direction: column;
            align-items: stretch;
            min-height: auto;
            padding: 96px 1.5rem 56px;
            gap: 3.5rem;
            text-align: left;
          }
          .hero-left { flex: 1 1 auto; max-width: 100%; }
          .hero-right { min-height: 0; }
        }

        @media (max-width: 480px) {
          .hero-section { padding: 88px 1.25rem 48px; }
        }

        /* Floating badges overlap and can overflow small viewports */
        @media (max-width: 720px) {
          .floating-badge { display: none; }
        }

        .hero-terminal-box { }
        @media (max-width: 480px) {
          .hero-terminal-body { padding: 16px !important; }
          .term-chrome-label { display: none; }
        }

        .hero-cta-row { display: flex; gap: 1rem; flex-wrap: wrap; }
        .hero-badge-row { display: flex; gap: 1.5rem; flex-wrap: wrap; }

        /* Features */
        .features-section { max-width: 1280px; margin: 0 auto; padding: 7rem 2.5rem; }
        .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
        @media (max-width: 980px) {
          .features-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 640px) {
          .features-section { padding: 4.5rem 1.25rem; }
          .features-grid { grid-template-columns: 1fr; gap: 1.25rem; }
        }

        /* How it works */
        .how-section {
          max-width: 1280px; margin: 0 auto;
          padding: 0 2.5rem 7rem;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 5rem;
          align-items: center;
        }
        .orbit-visual { min-height: 420px; }
        @media (max-width: 900px) {
          .how-section { grid-template-columns: 1fr; gap: 3rem; padding: 0 1.5rem 5rem; }
          .orbit-visual { min-height: 320px; transform: scale(0.85); }
        }
        @media (max-width: 480px) {
          .how-section { padding: 0 1.25rem 4rem; }
          .orbit-visual { min-height: 260px; transform: scale(0.68); }
        }

        /* CTA */
        .cta-section { padding: 0 2.5rem 8rem; text-align: center; }
        .cta-box { max-width: 700px; margin: 0 auto; padding: 4rem 3rem; }
        @media (max-width: 640px) {
          .cta-section { padding: 0 1.25rem 5rem; }
          .cta-box { padding: 2.5rem 1.5rem; border-radius: 18px; }
        }

        /* Footer */
        .footer-bar {
          max-width: 1280px; margin: 0 auto;
          padding: 2rem 2.5rem;
          display: flex; align-items: center; justify-content: space-between;
          gap: 1rem;
        }
        @media (max-width: 640px) {
          .footer-bar {
            flex-direction: column;
            text-align: center;
            padding: 2rem 1.25rem;
          }
        }
      `}</style>

      <Particles />
      <GridOverlay />
      <Nav />

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="hero-section" style={{ position: "relative", zIndex: 1 }}>
        {/* Left copy */}
        <div className="hero-left">
          <div className="hero-text hero-text-1" style={{
            display: "inline-flex", alignItems: "center", gap: "8px",
            padding: "6px 14px",
            background: "rgba(51,122,153,0.12)",
            border: "1px solid rgba(51,122,153,0.3)",
            borderRadius: 100, marginBottom: "1.5rem",
            fontSize: 12, fontWeight: 600, color: "#33AA99",
            letterSpacing: "0.08em",
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: "50%",
              background: "#33AA99", animation: "pulse 2s infinite",
            }} />
            AI-POWERED INTERVIEW PREPARATION
          </div>

          <h1 className="hero-text hero-text-2" style={{
            fontSize: "clamp(34px, 8vw, 62px)",
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: "-0.04em",
            color: "#E8E8F0",
            marginBottom: "1.25rem",
          }}>
            The AI that knows<br />
            <span style={{
              background: "linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>your resume</span>
            <br />inside out.
          </h1>

          <p className="hero-text hero-text-3" style={{
            color: "#8888A8", fontSize: "clamp(15px, 2.2vw, 17px)", lineHeight: 1.7,
            maxWidth: 440, marginBottom: "2rem",
          }}>
            Stop drilling random questions. Intervu.ai generates interviews
            from <em style={{ color: "#E8E8F0", fontStyle: "normal" }}>your actual projects, your own stack, and your real experience</em> — exactly how it'll feel on the day.
          </p>

          <div className="hero-text hero-text-4 hero-badge-row" style={{ marginTop: "2rem" }}>
            {["No credit card", "Resume-first", "Voice interviews"].map((t) => (
              <div key={t} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: 13, color: "#8888A8" }}>
                <span style={{ color: "#06B6D4" }}>✓</span> {t}
              </div>
            ))}
          </div>
        </div>

        {/* Right — terminal + floating badges */}
        <div className="hero-terminal hero-right">
          <HeroTerminal />
          {!isMobile && (
            <>
              <FloatingBadge
                text="📄 Resume parsed"
                color="#06B6D4"
                style={{ top: -16, left: -30, animationDelay: "0s" }}
              />
              <FloatingBadge
                text="⭐ 94/100 performance"
                style={{ bottom: 60, right: -20, animationDelay: "1.5s" }}
              />
              <FloatingBadge
                text="🔗 GitHub repo analyzed"
                color="#22C55E"
                style={{ bottom: -10, left: 40, animationDelay: "0.8s" }}
              />
            </>
          )}
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────────────────── */}
      <section className="features-section" style={{ position: "relative", zIndex: 1 }}>
        <div style={{ textAlign: "center", marginBottom: "4rem" }}>
          <div style={{
            display: "inline-block",
            color: "#34D399", fontSize: 12, fontWeight: 700,
            letterSpacing: "0.15em", marginBottom: "1rem",
          }}>PLATFORM MODULES</div>
          <h2 style={{
            fontSize: "clamp(28px, 5vw, 42px)", fontWeight: 900, letterSpacing: "-0.03em",
            color: "#E8E8F0", lineHeight: 1.1, marginBottom: "1rem",
          }}>
            Three ways to become<br />
            <span style={{ color: "#34D399" }}>interview-ready</span>
          </h2>
          <p style={{ color: "#8888A8", fontSize: 16, maxWidth: 500, margin: "0 auto" }}>
            Each module feeds the next. Your resume informs the repo analysis. Both feed the mock interview. Nothing is generic.
          </p>
        </div>

        <div className="features-grid">
          <FeatureCard
            icon="📄"
            title="Resume Intelligence"
            description="Upload your resume once. The AI generates 50–100 deeply personalized questions covering every project, skill, and experience — with hidden answers you reveal on your terms."
            accent="#34D399"
            tags={["AI Questions", "Hidden Answers", "Doubt Chat", "PDF Export"]}
            delay={0}
          />
          <FeatureCard
            icon="🔗"
            title="Repository Intelligence"
            description="Paste a GitHub URL. Intervu.ai dissects your folder structure, functions, APIs, and architecture to generate beginner → advanced questions your interviewer will actually ask."
            accent="#06B6D4"
            tags={["File-level Q&A", "Architecture", "Cross-questions", "Any Framework"]}
            delay={100}
          />
          <FeatureCard
            icon="🎙️"
            title="AI Mock Interviews"
            description="Voice-based sessions that blend your resume, repositories, and past sessions into one realistic interview. Speak your answers — get evaluated, scored, and improved in real time."
            accent="#22C55E"
            tags={["Voice-to-Text", "Live Feedback", "Performance Score", "Realistic Sim"]}
            delay={200}
          />
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
      <section className="how-section" style={{ position: "relative", zIndex: 1 }}>
        {/* Visual — orbit diagram */}
        <div className="orbit-visual" style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {/* Orbit rings */}
          {[200, 160, 120].map((size, i) => (
            <div key={i} style={{
              position: "absolute",
              width: size * 2, height: size * 2,
              border: `1px solid rgba(52,211,237,${0.08 + i * 0.04})`,
              borderRadius: "50%",
            }} />
          ))}
          {/* Center orb */}
          <div style={{
            width: 100, height: 100, borderRadius: "50%",
            background: "linear-gradient(135deg, #1E1E2E, #121218)",
            border: "2px solid rgba(52, 211, 153,0.2 )",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            animation: "glowPulse 3s ease-in-out infinite",
            zIndex: 1,
          }}>
            <span style={{ fontSize: 28 }}>🧠</span>
            <span style={{ color: "#34D399", fontSize: 10, fontWeight: 700, marginTop: 4 }}>AI CORE</span>
          </div>
          {/* Orbiting items */}
          {[
            { icon: "📄", label: "Resume", angle: 0, color: "#34D399", r: 130 },
            { icon: "🔗", label: "GitHub", angle: 120, color: "#34D399", r: 130 },
            { icon: "🎙️", label: "Voice", angle: 240, color: "#34D399", r: 130 },
          ].map((item) => {
            const rad = (item.angle * Math.PI) / 180;
            const x = Math.cos(rad) * item.r;
            const y = Math.sin(rad) * item.r;
            return (
              <div key={item.label} style={{
                position: "absolute",
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
                transform: "translate(-50%, -50%)",
                width: 60, height: 60, borderRadius: 14,
                background: item.color + "22",
                border: `1px solid ${item.color}55`,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                fontSize: 20,
              }}>
                {item.icon}
                <span style={{ color: item.color, fontSize: 9, fontWeight: 700, marginTop: 2 }}>{item.label}</span>
              </div>
            );
          })}
        </div>

        {/* Steps */}
        <div ref={howRef}>
          <div className="text-emerald-400" style={{
            color: "#34D399", fontSize: 12, fontWeight: 700,
            letterSpacing: "0.15em", marginBottom: "1rem",
          }
          }>HOW IT WORKS</div>
          <h2 style={{
            fontSize: "clamp(26px, 5vw, 36px)", fontWeight: 900, letterSpacing: "-0.03em",
            color: "#E8E8F0", marginBottom: "2.5rem", lineHeight: 1.15,
          }}>
            From signup to<br />
            <span style={{ color: "#06B6D4" }}>interview-ready</span><br />
            in minutes.
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            {[
              { title: "Sign up and upload your resume", desc: "One-time setup. Your resume becomes part of your permanent profile and powers everything from day one." },
              { title: "Explore Resume Intelligence", desc: "Get 50–100 questions tailored to your experience. Reveal answers when you're ready, ask follow-ups, export as PDF." },
              { title: "Analyze your GitHub repos", desc: "Paste a repo URL. Get questions at file level, function level, and architecture level — as deep as you want to go." },
              { title: "Take a voice mock interview", desc: "The AI combines everything it knows about you and runs a realistic interview. Speak. Get evaluated. Improve." },
            ].map((s, i) => (
              <Step key={i} num={i + 1} {...s} visible={howVisible} delay={i * 100} />
            ))}
          </div>
        </div>
      </section>


      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="cta-section" style={{ position: "relative", zIndex: 1 }}>
        <div className="cta-box" style={{
          background: "#0D0D14",
          border: "1px solid rgba(52,211,153,0.3)",
          borderRadius: 24,
          position: "relative",
          overflow: "hidden",
          animation: "glowPulse 4s ease-in-out infinite",
        }}>
          <div style={{
            position: "absolute", inset: 0,
            background: "radial-gradient(ellipse 80% 60% at 50% 100%, rgba(51,211,153,0.1), transparent)",
            pointerEvents: "none",
          }} />
          <div style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 12, color: "#34D399",
            letterSpacing: "0.15em", marginBottom: "1rem",
          }}>// YOUR_NEXT_INTERVIEW.PREPARE()</div>
          <h2 style={{
            fontSize: "clamp(26px, 6vw, 38px)", fontWeight: 900, color: "#E8E8F0",
            letterSpacing: "-0.03em", lineHeight: 1.1,
            marginBottom: "1rem",
          }}>
            The interview is about{" "}
            <span style={{
              background: "linear-gradient(135deg, #7C3AED, #06B6D4)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>you</span>.
            <br />Prepare like it.
          </h2>
          <p style={{ color: "#8888A8", fontSize: 16, marginBottom: "2rem", lineHeight: 1.6 }}>
            Upload your resume today. Intervu.ai will know your projects,
            question your decisions, and make sure you're ready for whatever they throw at you.
          </p>
          <button className="shimmer-btn" style={{
            border: "none", color: "#fff",
            padding: "16px 36px", borderRadius: 12,
            fontSize: 16, fontWeight: 700, cursor: "pointer",
            boxShadow: "0 4px 30px rgba(51,122,153,0.5)",
            background: "linear-gradient(135deg, #33DAA9, #3B82F6)",
            maxWidth: "100%",
          }}>
            Build your interview profile →
          </button>
          <div style={{ marginTop: "1.5rem", color: "#444460", fontSize: 13 }}>
            Free forever · No credit card needed · Set up in under 2 minutes
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────────────── */}
      <footer className="footer-bar" style={{ position: "relative", zIndex: 1, borderTop: "1px solid #1E1E2E" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Terminal size={16} className="text-emerald-400" />
            </div>
          </div>
          <span style={{ color: "#444460", fontSize: 13 }}>
            © 2026 Intervu.ai — All rights reserved
          </span>
        </div>
        <div style={{ display: "flex", gap: "1.5rem" }}>
          <p style={{
            color: "#444460", fontSize: 13, textDecoration: "none",
            transition: "color 0.2s",
          }}
          >Made with ❤️ by Payal & Palak</p>
        </div>
      </footer>
    </>
  );
}