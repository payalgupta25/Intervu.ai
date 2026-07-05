import {
  FileText,
  GitBranch,
  History,
  Settings,
  User,
  LogOut,
  Sparkles,
  Terminal,
  ChevronRight,
  Circle,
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
    <div className="flex items-center gap-2 font-mono text-[15px] sm:text-base text-emerald-300">
      <span className="text-zinc-600 select-none">$</span>
      <span>{text}</span>
      <span className="w-[9px] h-[18px] bg-emerald-400 animate-[blink_1s_steps(1)_infinite]" />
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

  const sessions = [
    { label: "Google SDE Mock", meta: "42m · system design", live: false },
    { label: "Resume Screening", meta: "12m · resume.js", live: false },
    { label: "Frontend Interview", meta: "28m · react/js", live: false },
    { label: "System Design Round", meta: "51m · scale", live: false },
  ];

  return (
    <div className="min-h-screen bg-[#050807] text-zinc-100 flex overflow-hidden">
      <style>{`
        @keyframes blink { 50% { opacity: 0; } }
        @keyframes floatSlow { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes riseIn {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .rise-in { animation: riseIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .scanline-grid {
          background-image:
            linear-gradient(rgba(62, 207, 106, 0.07) 1px, transparent 1px),
            linear-gradient(to right, rgba(62, 207, 106, 0.07) 1px, transparent 1px);
          background-size: 44px 44px;
        }
        .glow-border {
          position: relative;
        }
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

      {/* ================= SIDEBAR ================= */}
      <aside className="w-72 bg-[#080B09] border-r border-emerald-500/10 flex flex-col shrink-0">
        <div className="p-6 border-b border-emerald-500/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Terminal size={16} className="text-emerald-400" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Intervu<span className="text-emerald-400">.ai</span>
            </h1>
          </div>

          <p className="text-xs text-zinc-500 mt-3 font-mono tracking-wide">
            // your AI interview companion
          </p>
        </div>

        <div className="flex-1 p-5 overflow-y-auto">
          <p className="text-[11px] uppercase text-zinc-600 mb-4 tracking-[0.18em] font-mono">
            Recent Sessions
          </p>

          <div className="space-y-2">
            {sessions.map((item, idx) => (
              <button
                key={item.label}
                className="rise-in group w-full flex items-start gap-3 p-3 rounded-xl text-zinc-300 hover:bg-emerald-500/[0.06] border border-transparent hover:border-emerald-500/15 transition-all duration-200"
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                <History
                  size={15}
                  className="mt-0.5 text-zinc-600 group-hover:text-emerald-400 transition-colors shrink-0"
                />
                <span className="flex flex-col items-start min-w-0">
                  <span className="truncate text-sm">{item.label}</span>
                  <span className="text-[11px] text-zinc-600 font-mono truncate">
                    {item.meta}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 border-t border-emerald-500/10 space-y-1">
          <button
            onClick={() => navigate("/profile")}
            className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-emerald-500/[0.06] text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <User size={17} />
            <span className="text-sm">Profile</span>
          </button>

          
        </div>
      </aside>

      {/* ================= MAIN ================= */}
      <main className="flex-1 relative overflow-y-auto">
        {/* Background */}
        <div className="absolute inset-0 scanline-grid opacity-60" />
        <div
          className="absolute top-0 left-1/3 h-[420px] w-[420px] bg-emerald-500/10 blur-[150px] rounded-full"
          style={{ animation: "floatSlow 10s ease-in-out infinite" }}
        />
        <div
          className="absolute top-40 right-10 h-[280px] w-[280px] bg-amber-400/[0.06] blur-[130px] rounded-full"
          style={{ animation: "floatSlow 13s ease-in-out infinite reverse" }}
        />

        {/* NAVBAR */}
        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-emerald-500/10 backdrop-blur-xl bg-black/10">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">
              Welcome back,{" "}
              <span className="text-emerald-400">{fullName}</span>
            </h2>
            <p className="text-zinc-500 mt-1 text-sm">
              Ready to ace your next interview?
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl text-red-400 hover:bg-red-500/20 hover:border-red-500/30 transition-all duration-200"
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </nav>

        {/* HERO — terminal window as the thesis statement */}
        <section className="relative z-10 px-6 sm:px-10 pt-5 pb-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] text-xs font-mono text-emerald-300 mb-6">
              <Sparkles size={12} />
              AI-powered mock interviews
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold leading-[1.1] tracking-tight">
              Crack interviews <br />
              with <span className="text-emerald-400">AI-powered practice</span>
            </h1>

            <p className="text-zinc-400 mt-5 max-w-xl text-base sm:text-lg leading-relaxed">
              Practice technical interviews, analyze your resume, and prepare
              using your GitHub repositories with personalized AI feedback.
            </p>
          </div>
        </section>

        {/* CARDS */}
        <section className="relative z-10 px-6 sm:px-10 pb-14 pt-6">
          <div className="grid md:grid-cols-3 gap-6">
            {/* Resume */}
            <div className="glow-border rise-in group relative p-7 rounded-2xl bg-[#080B09] border border-emerald-500/10 hover:border-emerald-500/25 transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
              style={{ animationDelay: "80ms" }}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <FileText size={26} className="text-emerald-400" />
                </div>
                <span className="text-[11px] font-mono text-zinc-600">resume.js</span>
              </div>

              <h3 className="text-xl font-bold mb-2.5">Resume Practice</h3>
              <p className="text-zinc-400 text-sm leading-relaxed flex-1">
                Upload your resume and receive role-specific interview
                questions with AI-generated feedback.
              </p>

              <button
                onClick={() => navigate("/questionnaire")}
                className="mt-7 flex items-center gap-1.5 text-emerald-400 font-semibold text-sm group-hover:gap-2.5 transition-all duration-300"
              >
                Start Practice <ChevronRight size={16} />
              </button>
            </div>

            {/* Repo */}
            <Link
              to="/repo/analyze"
              className="glow-border rise-in group relative p-7 rounded-2xl bg-[#080B09] border border-emerald-500/10 hover:border-emerald-500/25 transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
              style={{ animationDelay: "160ms" }}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <GitBranch size={26} className="text-emerald-400" />
                </div>
                <span className="text-[11px] font-mono text-zinc-600">repo.py</span>
              </div>

              <h3 className="text-xl font-bold mb-2.5">Repo Practice</h3>
              <p className="text-zinc-400 text-sm leading-relaxed flex-1">
                Connect your GitHub repository and practice project-based
                interview questions generated by AI.
              </p>

              <button className="mt-7 flex items-center gap-1.5 text-emerald-400 font-semibold text-sm group-hover:gap-2.5 transition-all duration-300">
                Analyze Repository <ChevronRight size={16} />
              </button>
            </Link>

            {/* PRO */}
            <div
              className="rise-in group relative p-7 rounded-2xl bg-gradient-to-br from-emerald-500/[0.08] via-[#080B09] to-amber-400/[0.04] border border-emerald-500/20 hover:border-emerald-400/40 transition-all duration-300 hover:-translate-y-1.5 flex flex-col overflow-hidden"
              style={{ animationDelay: "240ms" }}
            >
              <div className="absolute -top-8 -right-8 w-28 h-28 bg-amber-400/10 blur-2xl rounded-full" />

              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-400/20 to-amber-400/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                  <Sparkles size={26} className="text-emerald-300" />
                </div>
                <span className="flex items-center gap-1 text-[11px] font-mono text-amber-300/80">
                  <Circle size={6} className="fill-amber-300 text-amber-300" />
                  pro
                </span>
              </div>

              <h3 className="text-xl font-bold mb-2.5">Intervu Pro</h3>
              <p className="text-zinc-300 text-sm leading-relaxed flex-1">
                Full AI mock interviews, voice rounds, behavioral analysis,
                system design, and advanced performance reports.
              </p>

              <button className="mt-7 px-5 py-2.5 rounded-xl bg-emerald-400 text-black font-bold text-sm hover:bg-emerald-300 transition-colors duration-200 w-fit">
                Upgrade Now
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}