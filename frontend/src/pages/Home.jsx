import {
  FileText,
  GitBranch,
  Sparkles,
  Terminal,
  ChevronRight,
  Circle,
  Power,
} from "lucide-react";

import { supabase } from "../lib/supabaseClient";
import { useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/* ----------------------------------------------------------------
   Signature element: a typed "prompt" that cycles through the
   different practice modes, styled like a real terminal line.
   ---------------------------------------------------------------- */
const PROMPTS = [
  "npx intervu --mode=resume",
  "npx intervu --mode=repo --target=github",
  "npx intervu --mode=system-design",
  "npx intervu --mode=behavioral --voice",
];

function TerminalPrompt() {
  const [text, setText] = useState("");
  const [promptIndex, setPromptIndex] = useState(0);
  const [phase, setPhase] = useState("typing"); // typing | pausing | deleting
  const timeoutRef = useRef(null);

  useEffect(() => {
    const current = PROMPTS[promptIndex];

    if (phase === "typing") {
      if (text.length < current.length) {
        timeoutRef.current = setTimeout(
          () => setText(current.slice(0, text.length + 1)),
          38
        );
      } else {
        timeoutRef.current = setTimeout(() => setPhase("pausing"), 1400);
      }
    } else if (phase === "pausing") {
      timeoutRef.current = setTimeout(() => setPhase("deleting"), 700);
    } else if (phase === "deleting") {
      if (text.length > 0) {
        timeoutRef.current = setTimeout(
          () => setText(text.slice(0, -1)),
          20
        );
      } else {
        setPromptIndex((i) => (i + 1) % PROMPTS.length);
        setPhase("typing");
      }
    }

    return () => clearTimeout(timeoutRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, phase]);

  return (
    <div className="flex items-center gap-2 font-mono text-sm sm:text-[15px] text-emerald-300">
      <span className="text-zinc-600 select-none">$</span>
      <span>{text}</span>
      <span className="w-[8px] h-[16px] bg-emerald-400 animate-[blink_1s_steps(1)_infinite]" />
    </div>
  );
}

export default function Home() {
  const [fullName, setFullName] = useState("there");
  const navigate = useNavigate();

  useEffect(() => {
    const loadUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const name =
        user?.user_metadata?.full_name ||
        user?.email?.split("@")[0] ||
        "there";

      setFullName(name);
    };

    loadUser();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const initial = fullName?.[0]?.toUpperCase() || "U";

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden overflow-y-auto bg-[#050807] text-zinc-100 flex flex-col">
      <style>{`
        @keyframes blink { 50% { opacity: 0; } }
        @keyframes floatSlow { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes riseIn {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .rise-in { animation: riseIn 0.55s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .scanline-grid {
          background-image:
            linear-gradient(rgba(62, 207, 106, 0.07) 1px, transparent 1px),
            linear-gradient(to right, rgba(62, 207, 106, 0.07) 1px, transparent 1px);
          background-size: 44px 44px;
        }
        .glow-border { position: relative; }
        .glow-border::before {
          content: "";
          position: absolute;
          inset: -1px;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(62,207,106,0.5), transparent 40%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
        }
        .glow-border:hover::before { opacity: 1; }
        ::selection { background: rgba(62,207,106,0.35); }
      `}</style>

      {/* ================= NAVBAR ================= */}
      <nav className="relative z-20 shrink-0 flex items-center justify-between px-6 sm:px-10 py-4 sm:py-5 border-b border-emerald-500/10 backdrop-blur-xl bg-black/20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Terminal size={16} className="text-emerald-400" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Intervu<span className="text-emerald-400">.ai</span>
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Agent */}
          <button
            onClick={() => navigate("/chat")}
            className="pl-3 pr-3 border border-emerald-500/50 p-1 rounded-xl"
          >
            🤖 Agent
          </button>
          {/* Profile */}
          <button
            onClick={() => navigate("/profile")}
            className="group flex items-center gap-2 pl-2 pr-3 sm:pr-4 py-2 rounded-xl border border-emerald-500/15 hover:border-emerald-500/30 hover:bg-emerald-500/[0.06] transition-all duration-200"
          >
            <span className="w-7 h-7 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-xs font-bold text-emerald-300 group-hover:scale-105 transition-transform">
              {initial}
            </span>
            <span className="hidden sm:inline text-sm text-zinc-300 max-w-[110px] truncate">
              {fullName}
            </span>
          </button>

          {/* Thematic logout: terminal "kill session" */}
          <button
            onClick={handleLogout}
            title="End session"
            className="group flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl border border-red-500/20 bg-red-500/[0.06] text-red-400 hover:bg-red-500/15 hover:border-red-500/35 transition-all duration-200 font-mono"
          >
            <Power
              size={15}
              className="group-hover:rotate-180 transition-transform duration-500"
            />
            <span className="hidden sm:inline text-sm">exit(0)</span>
          </button>
        </div>
      </nav>

      {/* ================= MAIN ================= */}
      <main className="relative lg:flex-1 lg:flex lg:flex-col lg:justify-center lg:min-h-0 lg:overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 scanline-grid opacity-60 pointer-events-none" />
        <div
          className="absolute top-0 left-1/3 h-[420px] w-[420px] bg-emerald-500/10 blur-[150px] rounded-full pointer-events-none"
          style={{ animation: "floatSlow 10s ease-in-out infinite" }}
        />
        <div
          className="absolute top-40 right-10 h-[280px] w-[280px] bg-amber-400/[0.06] blur-[130px] rounded-full pointer-events-none"
          style={{ animation: "floatSlow 13s ease-in-out infinite reverse" }}
        />

        {/* HERO */}
        <section className="relative z-10 px-6 sm:px-10 pt-8 lg:pt-6 pb-6 shrink-0">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] text-xs font-mono text-emerald-300 mb-5">
              <Sparkles size={12} />
              AI-powered mock interviews
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.1] tracking-tight">
              Welcome back, <span className="text-emerald-400">{fullName}</span>
            </h1>

            <p className="text-zinc-400 mt-4 max-w-xl text-base leading-relaxed">
              Practice technical interviews, analyze your resume, and prepare
              using your GitHub repositories with personalized AI feedback.
            </p>

            {/* Terminal window — signature element */}
            <div className="mt-6 rounded-xl border border-emerald-500/15 bg-black/40 overflow-hidden max-w-md">
              <div className="flex items-center gap-1.5 px-3 py-2 border-b border-emerald-500/10 bg-white/[0.02]">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
              </div>
              <div className="px-4 py-3">
                <TerminalPrompt />
              </div>
            </div>
          </div>
        </section>

        {/* CARDS */}
        <section className="relative z-10 px-6 sm:px-10 pb-8 lg:pb-8 lg:flex-1 lg:min-h-0">
          <div className="grid md:grid-cols-3 gap-5 lg:gap-6 h-full">
            {/* Resume */}
            <div
              className="glow-border rise-in group relative p-6 rounded-2xl bg-[#080B09] border border-emerald-500/10 hover:border-emerald-500/25 transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
              style={{ animationDelay: "80ms" }}
              onClick={() => navigate("/practice")}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <FileText size={22} className="text-emerald-400" />
                </div>
                <span className="text-[11px] font-mono text-zinc-600">resume.js</span>
              </div>

              <h3 className="text-lg font-bold mb-2">Resume Practice</h3>
              <p className="text-zinc-400 text-sm leading-relaxed flex-1">
                Upload your resume and receive role-specific interview
                questions with AI-generated feedback.
              </p>

              <button
                className="mt-6 flex items-center gap-1.5 text-emerald-400 font-semibold text-sm group-hover:gap-2.5 transition-all duration-300"
              >
                Start Practice <ChevronRight size={16} />
              </button>
            </div>

            {/* Repo */}
            <Link
              to="/repoanalyzer"
              className="glow-border rise-in group relative p-6 rounded-2xl bg-[#080B09] border border-emerald-500/10 hover:border-emerald-500/25 transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
              style={{ animationDelay: "160ms" }}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <GitBranch size={22} className="text-emerald-400" />
                </div>
                <span className="text-[11px] font-mono text-zinc-600">repo.py</span>
              </div>

              <h3 className="text-lg font-bold mb-2">Repo Practice</h3>
              <p className="text-zinc-400 text-sm leading-relaxed flex-1">
                Connect your GitHub repository and practice project-based
                interview questions generated by AI.
              </p>

              <button className="mt-6 flex items-center gap-1.5 text-emerald-400 font-semibold text-sm group-hover:gap-2.5 transition-all duration-300">
                Analyze Repository <ChevronRight size={16} />
              </button>
            </Link>

            {/* PRO */}
            <div
              className="rise-in group relative p-6 rounded-2xl bg-gradient-to-br from-emerald-500/[0.08] via-[#080B09] to-amber-400/[0.04] border border-emerald-500/20 hover:border-emerald-400/40 transition-all duration-300 hover:-translate-y-1.5 flex flex-col overflow-hidden"
              style={{ animationDelay: "240ms" }}
            >
              <div className="absolute -top-8 -right-8 w-28 h-28 bg-amber-400/10 blur-2xl rounded-full" />

              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400/20 to-amber-400/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <Sparkles size={22} className="text-emerald-300" />
                </div>
                <span className="flex items-center gap-1 text-[11px] font-mono text-amber-300/80">
                  <Circle size={6} className="fill-amber-300 text-amber-300" />
                  pro
                </span>
              </div>

              <h3 className="text-lg font-bold mb-2">Intervu Pro</h3>
              <p className="text-zinc-300 text-sm leading-relaxed flex-1">
                Full AI mock interviews, voice rounds, behavioral analysis,
                system design, and advanced performance reports.
              </p>
              <Link to="/pro">
              <button className="mt-6 px-5 py-2.5 rounded-xl bg-emerald-400 text-black font-bold text-sm hover:bg-emerald-300 transition-colors duration-200 w-fit">
                Upgrade Now
              </button>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
