import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Terminal } from "lucide-react";
/* ─── DESIGN TOKENS ────────────────────────────────────────────────────────
   void #06060A · deep #0D0D14 · surface #121218 · rim #1E1E2E · ink #E8E8F0
   ink-dim #8888A8 · ghost #444460 · violet #7C3AED · cyan #06B6D4 · emerald #34D399
   Signature element: live AI terminal that types interview questions in the hero.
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

function useViewport() {
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1280);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return { width, isMobile: width < 720, isTablet: width >= 720 && width < 1024 };
}

/* ─── PARTICLES ─────────────────────────────────────────────────────────── */
function Particles() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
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
    <canvas ref={canvasRef}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, opacity: 0.6 }} />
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
        <div style={{ width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Terminal size={16} className="text-emerald-400" />
          </div>
        </div>
        <span className="text-emerald-400" style={{ fontWeight: 700, fontSize: 17, letterSpacing: "-0.02em" }}>
          intervu<span className="text-emerald-400">.ai</span>
        </span>
      </div>
      <div style={{ display: "flex", gap: "12px" }}>
        <button className="nav-btn nav-btn-ghost" style={{
          background: "transparent", border: "1px solid #2E2E48",
          color: "#E8E8F0", borderRadius: 8, cursor: "pointer", transition: "all 0.2s",
        }}
          onClick={() => navigate("/login")}
        >Log in</button>
        <button className="nav-btn" style={{
          background: "linear-gradient(135deg, #10B982, #10B983,)",
          border: "none", color: "#fff", borderRadius: 8, cursor: "pointer",
          boxShadow: "0 0 20px rgba(51,122,153,0.4)", transition: "all 0.2s",
        }}
          onClick={() => navigate("/signup")}
          onMouseEnter={(e) => { e.target.style.boxShadow = "0 0 32px rgba(124,58,237,0.7)"; e.target.style.transform = "translateY(-1px)"; }}
          onMouseLeave={(e) => { e.target.style.boxShadow = "0 0 20px rgba(124,58,237,0.4)"; e.target.style.transform = "translateY(0)"; }}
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
      background: "#0D0D14", border: "1px solid #2E2E48", borderRadius: 14,
      overflow: "hidden", width: "100%", maxWidth: 680,
      boxShadow: "0 0 60px rgba(124,58,237,0.12), 0 0 120px rgba(6,182,212,0.06)",
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace",
    }}>
      <div style={{
        background: "#121218", padding: "12px 16px",
        display: "flex", alignItems: "center", gap: "8px", borderBottom: "1px solid #1E1E2E",
      }}>
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#FF5F57" }} />
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#FFBD2E" }} />
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#28C840" }} />
        <span className="term-chrome-label" style={{ marginLeft: "auto", color: "#444460", fontSize: 12 }}>
          intervu.ai — ai_interviewer.session
        </span>
      </div>
      <div className="hero-terminal-body" style={{ padding: "24px", minHeight: 160 }}>
        <div style={{ marginBottom: 16 }}>
          {[
            { c: "#7C3AED", t: "●  AI Interviewer connected" },
            { c: "#06B6D4", t: "→  Resume parsed: 14 skills, 6 projects detected" },
            { c: "#8888A8", t: "→  Repository: github.com/you/project-x analyzed" },
          ].map((line, i) => (
            <div key={i} style={{ display: "flex", gap: "10px", marginBottom: 6, animation: `fadeSlideIn 0.5s ease ${i * 0.15}s both` }}>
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
              display: "inline-block", width: 2, height: "1em", background: "#7C3AED",
              marginLeft: 2, verticalAlign: "text-bottom", opacity: cursor ? 1 : 0, transition: "opacity 0.1s",
            }} />
            <span style={{ color: "#9D5FFF" }}> ❞</span>
          </div>
        </div>
        <div className="hero-terminal-status" style={{
          marginTop: 20, padding: "10px 14px",
          background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.2)",
          borderRadius: 8, display: "flex", alignItems: "center", gap: "10px",
        }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#06B6D4", animation: "pulse 2s infinite" }} />
          <span style={{ color: "#8888A8", fontSize: 12 }}>Listening for your response…</span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {[1, 2, 3, 4, 5].map((b) => (
              <div key={b} style={{ width: 3, background: "#7C3AED", borderRadius: 2, animation: `waveBar 1.2s ease-in-out ${b * 0.12}s infinite` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── FLOATING BADGE ─────────────────────────────────────────────────────── */
function FloatingBadge({ text, color, style }) {
  return (
    <div className="floating-badge" style={{
      position: "absolute", background: "#0D0D14", border: `1px solid ${color}44`,
      borderRadius: 10, padding: "8px 14px", fontSize: 12, color, fontWeight: 600,
      boxShadow: "0 4px 20px rgba(0,0,0,0.4)", animation: "floatY 4s ease-in-out infinite",
      whiteSpace: "nowrap", ...style,
    }}>{text}</div>
  );
}

/* ═══════════════════════ REVAMPED SECTIONS (below hero) ═══════════════════ */

function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => e.isIntersecting && setV(true), { threshold });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, [threshold]);
  return [ref, v];
}

function Reveal({ children, delay = 0, style, className }) {
  const [ref, v] = useReveal();
  return (
    <div ref={ref} className={className} style={{
      opacity: v ? 1 : 0, transform: v ? "none" : "translateY(26px)",
      transition: `all .6s ease ${delay}ms`, ...style,
    }}>{children}</div>
  );
}

const Eyebrow = ({ children, color = "#34D399" }) => (
  <div style={{ color, fontSize: 12, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 14 }}>{children}</div>
);
const Title = ({ children }) => (
  <h2 style={{ fontSize: "clamp(28px,5vw,42px)", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1, color: "#E8E8F0", marginBottom: 14 }}>{children}</h2>
);
const Sub = ({ children }) => (
  <p style={{ color: "#8888A8", fontSize: 16, lineHeight: 1.7, maxWidth: 540 }}>{children}</p>
);

const VALUE_STRIP = ["Resume-first questions", "Repo-level depth", "Voice interviews", "Hidden answers", "Cross-questioning", "Scored feedback", "PDF export", "Free to start"];

const MODULES = [
  { icon: "📄", title: "Resume Intelligence", accent: "#34D399", span: 2,
    desc: "Upload once. Get 50–100 questions on every project, skill and role you listed, with answers hidden until you choose to reveal them.",
    points: ["Hidden answers", "Doubt chat for follow-ups", "Export to PDF"] },
  { icon: "🎙️", title: "AI Mock Interviews", accent: "#22C55E", span: 1,
    desc: "Speak your answers. Get scored and coached.",
    points: ["Voice-to-text", "Live feedback", "Performance score"] },
  { icon: "🔗", title: "Repository Intelligence", accent: "#06B6D4", span: 1,
    desc: "Paste a GitHub URL and get questions from your real code.",
    points: ["File-level Q&A", "Architecture", "Any framework"] },
  { icon: "🧭", title: "Progress Tracking", accent: "#7C3AED", span: 2,
    desc: "Every session feeds the next. See weak topics, repeat the ones you stumbled on, and watch your scores trend up over time.",
    points: ["Session history", "Weak-topic focus", "Adaptive follow-ups"] },
];

const AGENTS = [
  { name: "Resume Agent", icon: "📄", color: "#34D399", role: "Reads your resume like a hiring manager.",
    does: ["Extracts skills, projects and impact claims", "Flags vague bullets you'll be pushed on", "Writes tailored questions with model answers"],
    log: ["parse resume.pdf", "detect projects, stack, claims", "generate questions by difficulty"] },
  { name: "Repo Agent", icon: "🔗", color: "#06B6D4", role: "Reads your code the way a reviewer would.",
    does: ["Maps folders, routes, functions and data flow", "Asks why you made each design choice", "Scales from beginner to architecture-level"],
    log: ["clone and index repository", "map modules and dependencies", "draft design-decision questions"] },
  { name: "Interviewer Agent", icon: "🎙️", color: "#7C3AED", role: "Runs the live voice interview.",
    does: ["Blends resume, repos and past sessions", "Asks follow-ups based on what you just said", "Keeps pacing like a real round"],
    log: ["load your profile", "ask question, listen", "probe weak answer, go deeper"] },
  { name: "Evaluator Agent", icon: "📊", color: "#22C55E", role: "Scores answers honestly.",
    does: ["Rates clarity, depth and correctness", "Points out what a stronger answer includes", "Gives a score per session"],
    log: ["transcribe answer", "compare with expected points", "score and write feedback"] },
  { name: "Coach Agent", icon: "🧠", color: "#F59E0B", role: "Turns feedback into a plan.",
    does: ["Spots patterns across sessions", "Suggests what to practice next", "Answers your doubts in chat"],
    log: ["aggregate session history", "rank weak topics", "recommend next drill"] },
];

const VALUES = [
  { t: "Personal, never generic", d: "Every question comes from your own projects and stack." },
  { t: "Practice the real thing", d: "Voice answers build the habit of explaining out loud." },
  { t: "Understand your own code", d: "Be ready to defend the decisions in your repos." },
  { t: "Feedback you can act on", d: "Scores come with what to fix, not just a number." },
  { t: "Learn at your pace", d: "Hidden answers let you attempt first, then check." },
  { t: "Everything connected", d: "Resume, repos and sessions inform each other." },
];

const COMPARE = [
  ["Questions based on your resume", true, false],
  ["Questions from your actual code", true, false],
  ["Voice-based mock interviews", true, false],
  ["Adaptive follow-up questions", true, false],
  ["Scored feedback per session", true, false],
  ["Random question lists", false, true],
];

const STEPS = [
  ["Sign up & upload", "Your resume becomes your permanent profile."],
  ["Explore questions", "Reveal answers when ready, ask follow-ups."],
  ["Analyze repos", "File, function and architecture-level questions."],
  ["Mock interview", "Speak, get evaluated, improve."],
];

const FAQ = [
  ["Do I need a credit card?", "No. You can sign up and start practicing without one."],
  ["What does it need from me?", "A resume to begin with. Add GitHub repo links when you want code-level questions."],
  ["Does it work for any tech stack?", "Repository analysis is built to handle any framework, and questions follow whatever your code uses."],
  ["Are the answers shown right away?", "No. Answers stay hidden so you can attempt first and reveal when you choose."],
];

function Marquee() {
  const items = [...VALUE_STRIP, ...VALUE_STRIP];
  return (
    <div className="ls-marquee">
      <div className="ls-track">
        {items.map((t, i) => (
          <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 10, color: "#8888A8", fontSize: 13, fontWeight: 600, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
            <span style={{ color: "#34D399" }}>◆</span>{t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Modules() {
  return (
    <section className="ls-wrap">
      <Reveal style={{ marginBottom: 48 }}>
        <Eyebrow>PLATFORM MODULES</Eyebrow>
        <Title>One profile.<br /><span style={{ color: "#34D399" }}>Every kind of practice.</span></Title>
        <Sub>Each module feeds the next. Your resume informs the repo analysis, and both shape the mock interview.</Sub>
      </Reveal>
      <div className="ls-bento">
        {MODULES.map((m, i) => (
          <Reveal key={m.title} delay={i * 80} className={`ls-card span-${m.span}`} style={{ "--a": m.accent }}>
            <div className="ls-icon" style={{ background: m.accent + "22", border: `1px solid ${m.accent}44` }}>{m.icon}</div>
            <h3 style={{ color: "#E8E8F0", fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em", margin: "18px 0 8px" }}>{m.title}</h3>
            <p style={{ color: "#8888A8", fontSize: 14, lineHeight: 1.7, marginBottom: 18 }}>{m.desc}</p>
            <ul style={{ listStyle: "none", display: "flex", flexWrap: "wrap", gap: 8 }}>
              {m.points.map((p) => (
                <li key={p} style={{ fontSize: 12, fontWeight: 600, color: m.accent, background: m.accent + "15", border: `1px solid ${m.accent}30`, padding: "4px 10px", borderRadius: 6 }}>✓ {p}</li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Agents() {
  const [i, setI] = useState(0);
  const a = AGENTS[i];
  return (
    <section className="ls-wrap">
      <Reveal style={{ marginBottom: 48 }}>
        <Eyebrow color="#06B6D4">AI AGENTS</Eyebrow>
        <Title>A team of agents,<br /><span style={{ color: "#06B6D4" }}>working on your prep.</span></Title>
        <Sub>Each agent has one job. Together they read your background, question you, and coach you.</Sub>
      </Reveal>
      <Reveal className="ls-agents">
        <div className="ls-agent-list">
          {AGENTS.map((g, k) => (
            <button key={g.name} onClick={() => setI(k)} className="ls-agent-btn" style={{
              borderColor: k === i ? g.color + "88" : "#1E1E2E",
              background: k === i ? g.color + "14" : "#0D0D14",
            }}>
              <span style={{ fontSize: 20 }}>{g.icon}</span>
              <span style={{ color: k === i ? "#E8E8F0" : "#8888A8", fontWeight: 700, fontSize: 14 }}>{g.name}</span>
            </button>
          ))}
        </div>
        <div className="ls-agent-panel" style={{ borderColor: a.color + "44", boxShadow: `0 0 60px ${a.color}14` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
            <span style={{ fontSize: 28 }}>{a.icon}</span>
            <h3 style={{ color: "#E8E8F0", fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>{a.name}</h3>
          </div>
          <p style={{ color: a.color, fontSize: 14, fontWeight: 600, marginBottom: 18 }}>{a.role}</p>
          <ul style={{ listStyle: "none", display: "grid", gap: 10, marginBottom: 22 }}>
            {a.does.map((d) => (
              <li key={d} style={{ color: "#8888A8", fontSize: 14, lineHeight: 1.6, display: "flex", gap: 10 }}>
                <span style={{ color: a.color }}>✓</span>{d}
              </li>
            ))}
          </ul>
          <div key={a.name} style={{ background: "#06060A", border: "1px solid #1E1E2E", borderRadius: 10, padding: 16, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
            {a.log.map((l, k) => (
              <div key={l} style={{ color: "#8888A8", marginBottom: 4, animation: `fadeSlideIn .4s ease ${k * 0.2}s both` }}>
                <span style={{ color: a.color }}>$</span> {l}
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Values() {
  return (
    <section className="ls-wrap">
      <Reveal style={{ marginBottom: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Eyebrow color="#7C3AED">WHY INTERVU.AI</Eyebrow>
        <Title>Built around <span style={{ color: "#34D399" }}>you</span>.</Title>
      </Reveal>
      <div className="ls-values">
        {VALUES.map((v, k) => (
          <Reveal key={v.t} delay={k * 60} className="ls-value">
            <div style={{ color: "#34D399", fontFamily: "'JetBrains Mono', monospace", fontSize: 12, marginBottom: 10 }}>{String(k + 1).padStart(2, "0")}</div>
            <div style={{ color: "#E8E8F0", fontWeight: 700, fontSize: 16, marginBottom: 6 }}>{v.t}</div>
            <div style={{ color: "#8888A8", fontSize: 14, lineHeight: 1.6 }}>{v.d}</div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Flow() {
  return (
    <section className="ls-wrap">
      <Reveal style={{ marginBottom: 48 }}>
        <Eyebrow>HOW IT WORKS</Eyebrow>
        <Title>From signup to <span style={{ color: "#06B6D4" }}>interview-ready</span> in minutes.</Title>
      </Reveal>
      <div className="ls-flow">
        {STEPS.map(([t, d], k) => (
          <Reveal key={t} delay={k * 100} className="ls-step">
            <div className="ls-num">{String(k + 1).padStart(2, "0")}</div>
            <div style={{ color: "#E8E8F0", fontWeight: 700, fontSize: 16, margin: "14px 0 6px" }}>{t}</div>
            <div style={{ color: "#8888A8", fontSize: 14, lineHeight: 1.6 }}>{d}</div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Compare() {
  return (
    <section className="ls-wrap">
      <Reveal style={{ marginBottom: 36 }}>
        <Eyebrow color="#06B6D4">COMPARE</Eyebrow>
        <Title>Not another question bank.</Title>
      </Reveal>
      <Reveal className="ls-table">
        <div className="ls-row ls-head"><span /><span style={{ color: "#34D399" }}>Intervu.ai</span><span>Generic prep</span></div>
        {COMPARE.map(([t, a, b]) => (
          <div className="ls-row" key={t}>
            <span style={{ color: "#E8E8F0" }}>{t}</span>
            <span style={{ color: a ? "#34D399" : "#444460" }}>{a ? "✓" : "—"}</span>
            <span style={{ color: b ? "#8888A8" : "#444460" }}>{b ? "✓" : "—"}</span>
          </div>
        ))}
      </Reveal>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="ls-wrap" style={{ maxWidth: 800 }}>
      <Reveal style={{ marginBottom: 32 }}>
        <Eyebrow color="#7C3AED">FAQ</Eyebrow>
        <Title>Quick answers.</Title>
      </Reveal>
      <Reveal style={{ display: "grid", gap: 10 }}>
        {FAQ.map(([q, a], k) => (
          <div key={q} style={{ background: "#0D0D14", border: `1px solid ${open === k ? "#34D39955" : "#1E1E2E"}`, borderRadius: 12, overflow: "hidden", transition: "border .3s" }}>
            <button onClick={() => setOpen(open === k ? -1 : k)} style={{ width: "100%", background: "none", border: "none", color: "#E8E8F0", textAlign: "left", padding: "16px 20px", fontSize: 15, fontWeight: 600, cursor: "pointer", display: "flex", justifyContent: "space-between", fontFamily: "inherit" }}>
              {q}<span style={{ color: "#34D399" }}>{open === k ? "−" : "+"}</span>
            </button>
            {open === k && <div style={{ padding: "0 20px 18px", color: "#8888A8", fontSize: 14, lineHeight: 1.7 }}>{a}</div>}
          </div>
        ))}
      </Reveal>
    </section>
  );
}

function Cta() {
  const navigate = useNavigate();
  return (
   <section
  style={{
    width: "100%",
    maxWidth: 1100,
    margin: "0 auto",
    padding: "0 1.25rem 6rem",
    boxSizing: "border-box",
  }}
>
  <Reveal
    className="ls-cta"
    style={{
      textAlign: "center",
      padding: "56px 24px",
      borderRadius: 24,
      background: "radial-gradient(ellipse at top, rgba(16,185,129,0.12), transparent 70%)",
      border: "1px solid rgba(52,211,153,0.25)",
    }}
  >
    <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#34D399", letterSpacing: "0.15em", marginBottom: 16 }}>
      // YOUR_NEXT_INTERVIEW.PREPARE()
    </div>

    <h2 style={{ fontSize: "clamp(26px,6vw,40px)", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1, color: "#E8E8F0", marginBottom: 14 }}>
      The interview is about{" "}
      <span
        style={{
          display: "inline-block",
          backgroundImage: "linear-gradient(135deg,#34D399,#059669)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          WebkitTextFillColor: "transparent",
          color: "transparent",
        }}
      >
        you
      </span>
      .<br />Prepare like it.
    </h2>

    <p style={{ color: "#8888A8", fontSize: 16, lineHeight: 1.6, marginBottom: 28 }}>
      Upload your resume today and let your agents get to work.
    </p>

    <button
      onClick={() => navigate("/signup")}
      style={{
        background: "#10B981",
        color: "#04130C",
        fontWeight: 700,
        fontSize: 16,
        padding: "14px 32px",
        borderRadius: 16,
        border: "none",
        cursor: "pointer",
        boxShadow: "0 0 30px rgba(16,185,129,0.35)",
        transition: "background 0.2s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#34D399")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "#10B981")}
    >
      Build your interview profile →
    </button>

    <div style={{ marginTop: 20, color: "#444460", fontSize: 13 }}>
      Free to start · No credit card needed
    </div>
  </Reveal>
</section>
  );
}

function Footer() {
  return (
    <footer style={{ position: "relative", zIndex: 1, borderTop: "1px solid #1E1E2E", maxWidth: 1280, margin: "0 auto", padding: "2rem 1.5rem", display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <Terminal size={16} className="text-emerald-400" />
        </div>
        <span style={{ color: "#444460", fontSize: 13 }}>© 2026 Intervu.ai — All rights reserved</span>
      </div>
      <p style={{ color: "#444460", fontSize: 13 }}>Made with ❤️ by Payal & Palak</p>
    </footer>
  );
}

/* ─── MAIN COMPONENT ─────────────────────────────────────────────────────── */
export default function Start() {
  const { isMobile } = useViewport();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { overflow-x: hidden; max-width: 100%; }
        body, #root {
          background: #06060A; color: #E8E8F0;
          font-family: 'Inter', -apple-system, sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        img, svg, canvas { max-width: 100%; }

        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes heroFade { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.85); } }
        @keyframes waveBar { 0%, 100% { height: 6px; } 50% { height: 20px; } }
        @keyframes floatY { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
        @keyframes lsScroll { to { transform: translateX(-50%); } }

        .hero-text { animation: heroFade 0.8s ease both; }
        .hero-text-1 { animation-delay: 0.1s; }
        .hero-text-2 { animation-delay: 0.25s; }
        .hero-text-3 { animation-delay: 0.4s; }
        .hero-text-4 { animation-delay: 0.55s; }
        .hero-terminal { animation: heroFade 0.9s ease 0.3s both; }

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
          min-height: 100vh; display: flex; align-items: center;
          padding: 100px 2.5rem 80px; max-width: 1280px; margin: 0 auto; gap: 5rem;
        }
        .hero-left { flex: 0 0 520px; max-width: 520px; }
        .hero-right { flex: 1; position: relative; min-height: 360px; width: 100%; }
        @media (max-width: 1024px) {
          .hero-section { gap: 3rem; padding: 96px 2rem 60px; }
          .hero-left { flex: 0 0 460px; max-width: 460px; }
        }
        @media (max-width: 860px) {
          .hero-section { flex-direction: column; align-items: stretch; min-height: auto; padding: 96px 1.5rem 56px; gap: 3.5rem; text-align: left; }
          .hero-left { flex: 1 1 auto; max-width: 100%; }
          .hero-right { min-height: 0; }
        }
        @media (max-width: 480px) { .hero-section { padding: 88px 1.25rem 48px; } }
        @media (max-width: 720px) { .floating-badge { display: none; } }
        @media (max-width: 480px) {
          .hero-terminal-body { padding: 16px !important; }
          .term-chrome-label { display: none; }
        }
        .hero-badge-row { display: flex; gap: 1.5rem; flex-wrap: wrap; }

        /* ── Revamped sections ── */
        .ls-wrap { position: relative; z-index: 1; max-width: 1280px; margin: 0 auto; padding: 5rem 2.5rem; }
        .ls-marquee { position: relative; z-index: 1; overflow: hidden; border-top: 1px solid #1E1E2E; border-bottom: 1px solid #1E1E2E; background: rgba(13,13,20,.7); padding: 16px 0; }
        .ls-track { display: flex; gap: 48px; width: max-content; animation: lsScroll 30s linear infinite; }
        .ls-bento { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .ls-card { background: #0D0D14; border: 1px solid #1E1E2E; border-radius: 18px; padding: 28px; transition: all .35s ease; }
        .ls-card:hover { border-color: var(--a); box-shadow: 0 0 40px color-mix(in srgb, var(--a) 15%, transparent); }
        .ls-card.span-2 { grid-column: span 2; }
        .ls-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 22px; }
        .ls-agents { display: grid; grid-template-columns: 260px 1fr; gap: 20px; }
        .ls-agent-list { display: grid; gap: 10px; align-content: start; }
        .ls-agent-btn { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border: 1px solid; border-radius: 12px; cursor: pointer; transition: all .25s; font-family: inherit; text-align: left; }
        .ls-agent-panel { background: #0D0D14; border: 1px solid; border-radius: 18px; padding: 28px; transition: all .3s; }
        .ls-values { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .ls-value { background: linear-gradient(180deg, #121218, #0D0D14); border: 1px solid #1E1E2E; border-radius: 14px; padding: 24px; }
        .ls-flow { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
        .ls-step { border-top: 2px solid #1E1E2E; padding-top: 20px; }
        .ls-step:hover { border-top-color: #34D399; }
        .ls-num { width: 42px; height: 42px; border-radius: 10px; border: 1px solid rgba(52,211,153,.4); background: rgba(52,211,153,.12); color: #34D399; font-weight: 800; font-size: 15px; font-family: 'JetBrains Mono', monospace; display: flex; align-items: center; justify-content: center; }
        .ls-table { background: #0D0D14; border: 1px solid #1E1E2E; border-radius: 16px; overflow: hidden; }
        .ls-row { display: grid; grid-template-columns: 1fr 110px 110px; padding: 14px 22px; border-bottom: 1px solid #1E1E2E; font-size: 14px; text-align: center; }
        .ls-row span:first-child { text-align: left; }
        .ls-row:last-child { border-bottom: none; }
        .ls-head { background: #121218; font-weight: 700; color: #8888A8; font-size: 13px; }
        .ls-cta { max-width: 720px; margin: 0 auto; text-align: center; padding: 4rem 3rem; background-color: #0D0D14; border: 1px solid rgba(52,211,153,.3); border-radius: 24px; background-image: radial-gradient(ellipse 80% 60% at 50% 100%, rgba(52,211,153,.1), transparent); }
        .ls-btn { border: none; color: #fff; padding: 16px 36px; border-radius: 12px; font-size: 16px; font-weight: 700; cursor: pointer; background: linear-gradient(135deg, #33DAA9, #3B82F6); box-shadow: 0 4px 30px rgba(51,122,153,.5); transition: transform .2s; font-family: inherit; max-width: 100%; }
        .ls-btn:hover { transform: translateY(-2px); }
        @media (max-width: 980px) {
          .ls-bento, .ls-values { grid-template-columns: repeat(2, 1fr); }
          .ls-flow { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 760px) {
          .ls-agents { grid-template-columns: 1fr; }
          .ls-agent-list { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 640px) {
          .ls-wrap { padding: 3.5rem 1.25rem; }
          .ls-bento, .ls-values, .ls-flow { grid-template-columns: 1fr; }
          .ls-card.span-2 { grid-column: auto; }
          .ls-cta { padding: 2.5rem 1.25rem; }
          .ls-row { grid-template-columns: 1fr 70px 70px; padding: 12px 14px; }
        }
      `}</style>

      <Particles />
      <GridOverlay />
      <Nav />

      {/* ── HERO (unchanged) ─────────────────────────────────────────────── */}
      <section className="hero-section" style={{ position: "relative", zIndex: 1 }}>
        <div className="hero-left">
          <div className="hero-text hero-text-1" style={{
            display: "inline-flex", alignItems: "center", gap: "8px", padding: "6px 14px",
            background: "rgba(51,122,153,0.12)", border: "1px solid rgba(51,122,153,0.3)",
            borderRadius: 100, marginBottom: "1.5rem", fontSize: 12, fontWeight: 600,
            color: "#33AA99", letterSpacing: "0.08em",
          }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#33AA99", animation: "pulse 2s infinite" }} />
            AI-POWERED INTERVIEW PREPARATION
          </div>

          <h1 className="hero-text hero-text-2" style={{
            fontSize: "clamp(34px, 8vw, 62px)", fontWeight: 900, lineHeight: 1.05,
            letterSpacing: "-0.04em", color: "#E8E8F0", marginBottom: "1.25rem",
          }}>
            The AI that knows<br />
            <span style={{
              background: "linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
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

        <div className="hero-terminal hero-right">
          <HeroTerminal />
          {!isMobile && (
            <>
              <FloatingBadge text="📄 Resume parsed" color="#06B6D4" style={{ top: -16, left: -30, animationDelay: "0s" }} />
              <FloatingBadge text="⭐ 94/100 performance" style={{ bottom: 60, right: -20, animationDelay: "1.5s" }} />
              <FloatingBadge text="🔗 GitHub repo analyzed" color="#22C55E" style={{ bottom: -10, left: 40, animationDelay: "0.8s" }} />
            </>
          )}
        </div>
      </section>

      {/* ── REVAMPED SECTIONS ────────────────────────────────────────────── */}
      <Marquee />
      <Modules />
      <Agents />
      <Values />
      <Flow />
      <Compare />
      <Faq />
      <Cta />
      <Footer />
    </>
  );
}