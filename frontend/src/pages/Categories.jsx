// Categories.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award, Briefcase, Code2, FolderGit2, GraduationCap, Star, User,
  Sparkles, ChevronRight, Terminal,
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
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white gap-5 px-6">
        <div className="h-14 w-14 rounded-lg border border-white/10 bg-[#0a0a0a] flex items-center justify-center">
          <Terminal size={24} className="text-emerald-400" />
        </div>
        <p className="text-slate-400 text-center">
          No interview-ready sections were found. Upload a resume with skills, experience, projects, education, or other substantive sections to get started.
        </p>
        <button
          onClick={() => navigate("/dashboard")}
          className="rounded-lg bg-emerald-400 text-black font-semibold px-5 py-3 hover:bg-emerald-300 transition"
        >
          Go to Dashboard
        </button>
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
          <Sparkles size={14} className="text-emerald-400" />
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
