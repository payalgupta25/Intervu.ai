// Categories.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award, Briefcase, Code2, FolderGit2, GraduationCap, Star, User,
  Sparkles, ChevronRight, Terminal, FileText, UploadCloud, ArrowRight, CircleAlert,
} from "lucide-react";
import { getResumeCategories } from "../lib/resumeService";

const ICONS = {
  skills: Code2,
  projects: FolderGit2,
  experience: Briefcase,
  education: GraduationCap,
  achievements: Award,
  certifications: Star,
  other: User,
};

// File-extension tag shown top-right of each card — mirrors the "resume.js / repo.py" motif
const FILE_EXT = {
  skills: "skills.json",
  projects: "projects.py",
  experience: "experience.md",
  education: "education.sql",
  achievements: "wins.log",
  certifications: "certs.yml",
  other: "section.txt",
};



export default function Categories() {
  const navigate = useNavigate();

  const [parsedResume, setParsedResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadCategories() {
      try {
        const result = await getResumeCategories();
        if (mounted) setParsedResume(result);
      } catch (err) {
        console.error(err);
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadCategories();
    return () => { mounted = false; };
  }, []);

  const categories = Array.isArray(parsedResume)
  ? parsedResume
  : [];

  // ---------- Loading state ----------
  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 [background-image:radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative w-full max-w-md mx-6 rounded-xl border border-white/10 bg-[#0a0a0a] overflow-hidden">
          <div className="flex items-center gap-1.5 px-4 py-3 border-b border-white/10">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <div className="px-5 py-6 font-mono text-sm text-emerald-400">
            $ npx intervu --mode=categories
            <span className="ml-1 inline-block w-2 h-4 bg-emerald-400 align-middle animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // ---------- Error state ----------
  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-xl border border-red-500/20 bg-red-500/[0.03] p-6">
          <p className="font-mono text-xs text-red-400 mb-2">// error</p>
          <p className="text-slate-300">{error}</p>
        </div>
      </div>
    );
  }

  // ---------- Empty state ----------
  if (!parsedResume?.length) {
    return (
      <div className="min-h-screen bg-[#070A08] text-white relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 [background-image:radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="pointer-events-none absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full bg-rose-400/10 blur-[100px]" />
        <main className="relative mx-auto flex min-h-screen max-w-6xl items-center px-6 py-16 md:px-10">
          <div className="grid w-full items-center gap-14 lg:grid-cols-[1fr_0.9fr]">
            <section className="max-w-xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-400/[.06] px-3.5 py-1.5">
                <CircleAlert size={14} className="text-rose-400" />
                <span className="font-mono text-xs tracking-wide text-slate-300">OOPS · RESUME NOT FOUND</span>
              </div>
              <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Upload your resume to <span className="text-rose-400">get started.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-slate-400">
                Get interview questions based on your experience.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => navigate("/profile", { state: { returnTo: "/practice" } })}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-500 px-5 py-3 font-semibold text-white transition hover:bg-rose-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
                >
                  <UploadCloud size={18} /> Upload your resume <ArrowRight size={17} />
                </button>
                <span className="text-xs text-slate-500">PDF · up to 5 MB</span>
              </div>
              <button onClick={() => navigate("/dashboard")} className="mt-6 text-sm text-slate-500 transition hover:text-slate-300">
                Back to dashboard
              </button>
            </section>

            <div className="relative mx-auto w-full max-w-sm" aria-hidden="true">
              <div className="absolute inset-8 rounded-full bg-rose-400/10 blur-3xl" />
              <div className="relative rotate-[-3deg] rounded-2xl border border-white/10 bg-[#0C110E] p-5 shadow-2xl shadow-black/50">
                <div className="flex items-center justify-between border-b border-white/[.08] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-400/10 text-rose-400"><FileText size={21} /></div>
                    <div><div className="h-2 w-24 rounded bg-slate-200/80" /><div className="mt-2 h-1.5 w-16 rounded bg-slate-600/70" /></div>
                  </div>
                  <span className="rounded border border-rose-400/20 px-2 py-1 font-mono text-[9px] text-rose-300">RESUME.PDF</span>
                </div>
                <div className="space-y-5 py-5">
                  {[["EXPERIENCE", ["w-full", "w-4/5"]], ["PROJECTS", ["w-11/12", "w-3/4"]], ["SKILLS", ["w-4/5", "w-2/3"]]].map(([title, lines]) => (
                    <div key={title}>
                      <p className="mb-2 font-mono text-[9px] tracking-[.2em] text-rose-300">{title}</p>
                      {lines.map((width, index) => <div key={index} className={`mb-1.5 h-1.5 rounded bg-white/[.12] ${width}`} />)}
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-dashed border-rose-400/30 bg-rose-400/[.04] p-3 text-center font-mono text-[10px] text-rose-300">YOUR EXPERIENCE → PRACTICE QUESTIONS</div>
              </div>
              <div className="absolute -right-3 top-24 rounded-xl border border-rose-400/20 bg-[#171012] px-3 py-2 shadow-xl">
                <div className="flex items-center gap-2 text-xs text-slate-200"><Sparkles size={14} className="text-rose-400" /> Tailored for you</div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ---------- Main state ----------
  return (
    <div className="min-h-screen bg-black text-white relative">
      <div className="pointer-events-none fixed inset-0 [background-image:radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="relative px-6 md:px-10 py-14 max-w-6xl mx-auto">
        {/* eyebrow pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/[0.06] px-3.5 py-1.5 mb-6">
          <FileText size={14} className="text-emerald-400" />
          <span className="font-mono text-xs text-emerald-300 tracking-wide">
            resume-driven practice sections
          </span>
        </div>

        <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-tight">
          Resume <span className="text-emerald-400">Categories</span>
        </h1>
        <p className="text-slate-400 mt-3 mb-12 max-w-xl">
          Select a section from your resume to begin interview practice.
        </p>

        {/* grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {categories.map((category) => {
            const key = category.key;
            const Icon = ICONS[category.category_type] || User;
            const count = category.count || 1;
            const ext = category.ext || FILE_EXT[category.category_type] || "section.txt";

            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  const lowerKey = category.category_type || key.toLowerCase();

                  // Chahe 'Technical Skills' ho ya 'Skills', humesha '/practice/skills' par bhejega
                  if (lowerKey.includes("skill")) {
                    navigate("/practice/skills");
                  } else {
                    // Section names are data from the resume, not a fixed route list.
                    navigate(`/practice/section/${encodeURIComponent(key)}`);
                  }
                }}
                className="group text-left rounded-xl border border-white/10 bg-[#0a0a0a] p-6 transition-all duration-200 hover:border-emerald-400/40 hover:-translate-y-1 flex flex-col"
              >
                <div className="flex items-start justify-between mb-8">
                  <div className="h-11 w-11 rounded-lg bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center">
                    <Icon size={20} className="text-emerald-400" />
                  </div>
                  <span className="font-mono text-xs text-slate-600">{ext}</span>
                </div>

                <h2 className="text-lg font-semibold capitalize">{category.title || key}</h2>
                <p className="mt-2 text-sm text-slate-400 flex-1">
                  {count} item{count !== 1 ? "s" : ""} ready for practice questions.
                </p>

                <span className="mt-6 inline-flex items-center gap-1 font-medium text-emerald-400 text-sm">
                  Start Practice
                  <ChevronRight
                    size={16}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
