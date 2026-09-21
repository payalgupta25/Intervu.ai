// // Categories.jsx
// import { useEffect, useMemo, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   Award, Briefcase, Code2, FolderGit2, GraduationCap, Star, User,
// } from "lucide-react";
// import { getParsedResume } from "../lib/resumeService";

// const ICONS = {
//   skills: Code2,
//   projects: FolderGit2,
//   experience: Briefcase,
//   education: GraduationCap,
//   achievements: Award,
//   certifications: Star,
//   summary: User,
// };

// function getCategories(parsedResume) {
//   const sections = parsedResume?.sections || {};

//   return Object.entries(sections).filter(([, value]) => {
//     if (value == null) return false;
//     if (Array.isArray(value)) return value.length > 0;
//     if (typeof value === "object") return Object.keys(value).length > 0;
//     return String(value).trim() !== "";
//   });
// }

// export default function Categories() {
//   const navigate = useNavigate();

//   const [parsedResume, setParsedResume] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     let mounted = true;

//     async function loadResume() {
//       try {
//         const resume = await getParsedResume();
//         if (mounted) setParsedResume(resume);
//       } catch (err) {
//         console.error(err);
//         if (mounted) setError(err.message);
//       } finally {
//         if (mounted) setLoading(false);
//       }
//     }

//     loadResume();
//     return () => { mounted = false; };
//   }, []);

//   const categories = useMemo(() => getCategories(parsedResume), [parsedResume]);

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-xl">
//         Loading Resume...
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="min-h-screen bg-slate-950 flex items-center justify-center text-red-400">
//         {error}
//       </div>
//     );
//   }

//   if (!parsedResume) {
//     return (
//       <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white gap-4">
//         <p>No resume found. Upload one to get started.</p>
//         <button
//           onClick={() => navigate("/dashboard")}
//           className="rounded-lg bg-indigo-600 px-5 py-3 hover:bg-indigo-500 transition"
//         >
//           Go to Dashboard
//         </button>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-slate-950 text-white px-10 py-12">
//       <h1 className="text-4xl font-bold">Resume Categories</h1>
//       <p className="text-slate-400 mt-2 mb-10">
//         Select a section from your resume to begin interview practice.
//       </p>

//       <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
//         {categories.map(([key, value]) => {
//           const Icon = ICONS[key.toLowerCase()] || User;
//           console.log("key", key , value);
//           const count = Array.isArray(value)
//             ? value.length
//             : typeof value === "object"
//             ? Object.keys(value).length
//             : 1;

//           return (
//             <button
//               key={key}
//               type="button"
//               onClick={() => {
//                 if(key === "Skills"){
//                     navigate("/practice/skills");};
//                 }
//               }
//               className="text-left rounded-2xl border border-slate-800 bg-slate-900 p-7 transition-all hover:border-indigo-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10"
//             >
//               <Icon size={42} className="text-indigo-400 mb-5" />
//               <h2 className="text-2xl font-semibold capitalize">{key}</h2>
//               <p className="mt-2 text-slate-400">
//                 {count} item{count !== 1 ? "s" : ""}
//               </p>
//             </button>
//           );
//         })}
//       </div>
//     </div>
//   );
// }


// Categories.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award, Briefcase, Code2, FolderGit2, GraduationCap, Star, User,
  Sparkles, ChevronRight, Terminal,
} from "lucide-react";
import { getParsedResume } from "../lib/resumeService";

const ICONS = {
  skills: Code2,
  projects: FolderGit2,
  experience: Briefcase,
  education: GraduationCap,
  achievements: Award,
  certifications: Star,
  summary: User,
};

// File-extension tag shown top-right of each card — mirrors the "resume.js / repo.py" motif
const FILE_EXT = {
  skills: "skills.json",
  projects: "projects.py",
  experience: "experience.md",
  education: "education.sql",
  achievements: "wins.log",
  certifications: "certs.yml",
  summary: "summary.txt",
};

// Helper function to dynamically count items inside any structure
// function getSectionCount(value) {
//   if (value == null) return 0;

//   // 1. Array of items
//   if (Array.isArray(value)) {
//     return value.length;
//   }

//   // 2. Object of items/categories
//   if (typeof value === "object") {
//     const values = Object.values(value);
//     const hasArrays = values.some((val) => Array.isArray(val));
//     if (hasArrays) {
//       return values.reduce((sum, item) => sum + (Array.isArray(item) ? item.length : 1), 0);
//     }
//     return Object.keys(value).length;
//   }

//   // 3. String Value (Your actual parsed format)
//   if (typeof value === "string") {
//     const str = value.trim();
//     if (!str) return 0;

//     // A. Check for bullet points (e.g. "– Architected...", "• Built...")
//     const bulletMatches = str.match(/^[•\-–—]\s+/gm);
//     if (bulletMatches && bulletMatches.length > 0) {
//       return bulletMatches.length;
//     }

//     // B. Check for skill category lines with colons (e.g. "Languages: Java...", "Tools: Git...")
//     const colonLines = str.split("\n").filter((line) => line.includes(":") && line.trim().length > 3);
//     if (colonLines.length > 0) {
//       return colonLines.length;
//     }

//     // C. Check for distinct paragraphs / double newlines (e.g. Education blocks)
//     const blocks = str.split(/\n\s*\n/).filter((b) => b.trim().length > 0);
//     if (blocks.length > 1) {
//       return blocks.length;
//     }

//     // D. Fallback: non-empty line count
//     const lines = str.split("\n").filter((l) => l.trim().length > 0);
//     return lines.length || 1;
//   }

//   return 1;
// } //TODO: count incorrect

function getSectionCount(key, value, parsedResume) {
  const lowerKey = key.toLowerCase();

  // Agar section skills ka hai, toh direct root level 'skills' array ka count return karo
  if (lowerKey.includes("skill") && Array.isArray(parsedResume?.skills)) {
    return parsedResume.skills.length;
  }

  if (Array.isArray(value)) return value.length;

  if (typeof value === "string") {
    const lines = value.split("\n").filter((l) => l.trim().length > 0);
    return lines.length || 1;
  }

  return 1;
}
function getCategories(parsedResume) {
  const sections = parsedResume?.sections || {};

  const categories = Object.entries(sections).filter(
    ([key, value]) => getSectionCount(key, value, parsedResume) > 0
  );

  // Skills live at root level, not inside sections — add it manually
  if (Array.isArray(parsedResume?.skills) && parsedResume.skills.length > 0) {
    categories.unshift(["Skills", parsedResume.skills]);
  }

  return categories;
}

export default function Categories() {
  const navigate = useNavigate();

  const [parsedResume, setParsedResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadResume() {
      try {
        const resume = await getParsedResume();
        if (mounted) setParsedResume(resume);
      } catch (err) {
        console.error(err);
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadResume();
    return () => { mounted = false; };
  }, []);

  const categories = useMemo(() => getCategories(parsedResume), [parsedResume]);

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
  if (!parsedResume) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white gap-5 px-6">
        <div className="h-14 w-14 rounded-lg border border-white/10 bg-[#0a0a0a] flex items-center justify-center">
          <Terminal size={24} className="text-emerald-400" />
        </div>
        <p className="text-slate-400 text-center">
          No resume found. Upload one to get started.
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
          {categories.map(([key, value]) => {
            const Icon = ICONS[key.toLowerCase()] || User;
            const count = getSectionCount(key, value, parsedResume);
            const normalizedKey = key.toLowerCase();
            const ext = FILE_EXT[normalizedKey] || `${normalizedKey}.txt`;

            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  const lowerKey = key.toLowerCase();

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

                <h2 className="text-lg font-semibold capitalize">{key}</h2>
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
