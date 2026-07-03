import {
  FileText,
  GitBranch,
  History,
  Settings,
  User,
  LogOut,
} from "lucide-react";

import { supabase } from "../lib/supabaseClient";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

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

  return (
    <div className="min-h-screen bg-black text-white flex overflow-hidden">

      {/* ================= SIDEBAR ================= */}
      <aside className="w-72 bg-zinc-950 border-r border-green-500/10 flex flex-col">
        <div className="p-6 border-b border-green-500/10">
          <h1 className="text-3xl font-bold text-green-400">
            Intervu<span className="text-white">.ai</span>
          </h1>

          <p className="text-sm text-zinc-500 mt-2">
            Your AI Interview Companion
          </p>
        </div>

        <div className="flex-1 p-5">
          <p className="text-xs uppercase text-zinc-500 mb-4 tracking-widest">
            Recent Sessions
          </p>

          <div className="space-y-3">
            {[
              "Google SDE Mock",
              "Resume Screening",
              "Frontend Interview",
              "System Design Round",
            ].map((item) => (
              <button
                key={item}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-zinc-300 hover:bg-zinc-900 transition"
              >
                <History size={16} />
                <span className="truncate">{item}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 border-t border-green-500/10 space-y-2">
        <button
          onClick={() => navigate("/profile")}
          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-900 text-zinc-300"
        >
          <User size={18} />
          Profile
        </button>

          <button className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-900 text-zinc-300">
            <Settings size={18} />
            Settings
          </button>
        </div>
      </aside>

      {/* ================= MAIN ================= */}
      <main className="flex-1 relative">

        {/* Background */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              linear-gradient(rgba(34,197,94,0.12) 1px, transparent 1px),
              linear-gradient(to right, rgba(34,197,94,0.12) 1px, transparent 1px)
            `,
            backgroundSize: "50px 50px",
          }}
        />

        <div className="absolute top-0 left-1/3 h-[400px] w-[400px] bg-green-500/10 blur-[140px] rounded-full" />

        {/* NAVBAR */}
        <nav className="relative z-10 flex items-center justify-between px-10 py-6 border-b border-green-500/10 backdrop-blur-xl">

          <div>
            <h2 className="text-2xl font-bold">
              Welcome back,{" "}
              <span className="text-green-400">{fullName}</span>
            </h2>

            <p className="text-zinc-500 mt-1">
              Ready to ace your next interview?
            </p>
          </div>

          <button onClick={handleLogout} className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-5 py-3 rounded-xl text-red-400 hover:bg-red-500/20 transition">
            <LogOut size={18} />
            Logout
          </button>
        </nav>

        {/* HERO */}
        <section className="relative z-10 px-10 py-12">

          <div className="mb-12">
            <h1 className="text-5xl font-bold leading-tight">
              Crack Interviews <br />
              with <span className="text-green-400">AI-Powered Practice</span>
            </h1>

            <p className="text-zinc-400 mt-5 max-w-2xl text-lg">
              Practice technical interviews, analyze your resume,
              and prepare using your GitHub repositories with
              personalized AI feedback.
            </p>
          </div>

          {/* CARDS */}
          <div className="grid md:grid-cols-3 gap-8">

            {/* Resume */}
            <div className="group p-8 rounded-3xl bg-zinc-950 border border-green-500/10 hover:border-green-500/30 transition hover:-translate-y-2">

              <div className="w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center mb-6">
                <FileText
                  size={30}
                  className="text-green-400"
                />
              </div>

              <h3 className="text-2xl font-bold mb-3">
                Resume Practice
              </h3>

              <p className="text-zinc-400">
                Upload your resume and receive
                role-specific interview questions
                with AI-generated feedback.
              </p>

              <button onClick={() => {navigate("/questionnaire")}} className="mt-8 text-green-400 font-semibold">
                Start Practice →
              </button>
            </div>

            {/* Repo */}
            <Link to={'/repo/analyze'} className="group p-8 rounded-3xl bg-zinc-950 border border-green-500/10 hover:border-green-500/30 transition hover:-translate-y-2">

              <div className="w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center mb-6">
                <GitBranch
                  size={30}
                  className="text-green-400"
                />
              </div>

              <h3 className="text-2xl font-bold mb-3">
                Repo Practice
              </h3>

              <p className="text-zinc-400">
                Connect your GitHub repository and
                practice project-based interview
                questions generated by AI.
              </p>

              <button className="mt-8 text-green-400 font-semibold">
                Analyze Repository →
              </button>
            </Link>

            {/* PRO */}
            <div className="group p-8 rounded-3xl bg-gradient-to-br from-green-500/10 to-emerald-500/5 border border-green-500/20 hover:border-green-400 transition hover:-translate-y-2">

              <div className="w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center mb-6">
                
                 
              </div>


              <h3 className="text-2xl font-bold mb-3">
                Intervu Pro
              </h3>

              <p className="text-zinc-300">
                Full AI mock interviews, voice rounds,
                behavioral analysis, system design,
                and advanced performance reports.
              </p>

              <button className="mt-8 px-6 py-3 rounded-xl bg-green-400 text-black font-bold hover:bg-green-300 transition">
                Upgrade Now
              </button>
            </div>

          </div>
        </section>
      </main>
    </div>
  );
}
