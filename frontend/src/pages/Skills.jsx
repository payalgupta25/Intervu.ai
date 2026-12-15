import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Code2, ChevronRight, Terminal, Braces, Search } from "lucide-react";
import { getParsedResume } from "../lib/resumeService";
import { supabase } from "../lib/supabaseClient";

// Non-technical patterns (soft skills, behavioral traits, achievements, metrics, sentences)
const NON_TECHNICAL_PATTERNS = [
  // Soft skills & interpersonal
  /\b(communication|verbal|written|listening)\b/i,
  /\b(collaboration|teamwork|team player|team work)\b/i,
  /\b(quick learner|fast learner|eager to learn|adaptab\w*|learning agility)\b/i,
  /\b(public speaking|presentation|storytelling)\b/i,
  /\b(problem solving|problem solver|critical thinking|analytical thinking|creative thinking)\b/i,
  /\b(time management|organization skills?|multitask\w*|punctual\w*|work ethic)\b/i,
  /\b(leadership|people management|decision making|negotiat\w*|conflict resolution)\b/i,
  /\b(detail[- ]oriented|self[- ]motivated|hardworking|hard[- ]working)\b/i,
  /\b(interpersonal|emotional intelligence|empathy|creativity)\b/i,

  // Resume achievements, metrics, coding platforms, claims & sentences
  /\d+\+?\s*(problems?|questions?|leetcode|gfg|geeksforgeeks|contest|stars?|rating)/i,
  /\b(leetcode|geeksforgeeks|gfg|codeforces|codechef|hackerrank)\b/i,
  /^(solved|participated|achieved|scored|ranked|secured|experienced in|proficient in|knowledge of|familiar with|certified in)\b/i,

  // Common hobbies / non-tech
  /\b(cricket|football|chess|gaming|music|photography|traveling|travelling|reading|dancing)\b/i,
];

// Curated list of known technical terms, programming languages, databases, tools, & core CS topics
const KNOWN_TECHNICAL_SET = new Set([
  // Languages
  "c", "c++", "c#", "python", "javascript", "typescript", "java", "go", "golang",
  "rust", "ruby", "php", "swift", "kotlin", "dart", "r", "scala", "perl", "lua",
  "html", "html5", "css", "css3", "sql", "bash", "shell", "powershell", "solidity",

  // Core CS subjects & concepts
  "dbms", "rdbms", "os", "operating systems", "operating system",
  "computer networks", "networking", "computer architecture", "coa",
  "software engineering", "data structures", "algorithms", "dsa",
  "oop", "oops", "object oriented programming", "system design",
  "distributed systems", "compiler design", "cryptography", "theory of computation",

  // Frameworks & Web / Mobile
  "react", "react.js", "reactjs", "react native", "next.js", "nextjs",
  "vue", "vue.js", "angular", "svelte", "node.js", "nodejs", "express",
  "express.js", "nestjs", "django", "flask", "fastapi", "spring",
  "spring boot", "asp.net", ".net", "laravel", "ruby on rails", "rails",
  "flutter", "tailwind", "tailwind css", "bootstrap", "redux", "graphql",
  "rest api", "rest apis", "restful api", "restful apis", "websockets",

  // Databases, Cloud, DevOps & Tools
  "mysql", "postgresql", "postgres", "mongodb", "redis", "sqlite", "oracle",
  "cassandra", "dynamodb", "mariadb", "firebase", "supabase", "git", "github",
  "gitlab", "docker", "kubernetes", "k8s", "aws", "azure", "gcp", "linux", "unix",
  "postman", "kafka", "rabbitmq", "nginx", "ci/cd", "devops", "cloud computing",

  // AI / ML / Data
  "machine learning", "deep learning", "artificial intelligence", "ai", "ml",
  "nlp", "computer vision", "data science", "data analytics", "pandas", "numpy",
  "tensorflow", "pytorch", "scikit-learn", "keras", "opencv",
]);

function isTechnicalSkill(skill) {
  if (!skill || typeof skill !== "string") return false;
  const trimmed = skill.trim();
  const lower = trimmed.toLowerCase();

  // Too long or too many words to be a technical skill/language
  if (trimmed.length < 2 || trimmed.length > 35) return false;
  const wordCount = trimmed.split(/\s+/).length;
  if (wordCount > 4) return false;

  // Exact match with known technical skills/languages
  if (KNOWN_TECHNICAL_SET.has(lower)) return true;

  // Reject non-technical / soft-skills / metrics
  for (const pattern of NON_TECHNICAL_PATTERNS) {
    if (pattern.test(trimmed)) {
      return false;
    }
  }

  return true;
}

function normalizeSkills(rawSkills, rawTechnologies) {
  const allItems = [
    ...(Array.isArray(rawSkills) ? rawSkills : rawSkills ? [rawSkills] : []),
    ...(Array.isArray(rawTechnologies) ? rawTechnologies : rawTechnologies ? [rawTechnologies] : []),
  ];

  const list = allItems.flatMap((s) => {
    if (typeof s === "string") {
      return s.split(/[,;]+/).map((item) => item.trim());
    }
    if (Array.isArray(s?.technologies)) {
      return s.technologies.flatMap((t) =>
        typeof t === "string" ? t.split(/[,;]+/).map((item) => item.trim()) : []
      );
    }
    return s?.name ? [String(s.name).trim()] : [];
  });

  const unique = [...new Set(list)].filter(Boolean);
  return unique.filter(isTechnicalSkill);
}

export default function Skills() {
  const navigate = useNavigate();

  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [skillProgress, setSkillProgress] = useState({});

  useEffect(() => {
    let mounted = true;

    async function loadSkills() {
      try {
        const parsedResume = await getParsedResume();
        if (!mounted) return;

        const filteredSkills = normalizeSkills(
          parsedResume?.skills,
          parsedResume?.technologies
        );

        setSkills(filteredSkills);

        if (filteredSkills.length) {
          void (async () => {
            try {
              const { data: { session } } = await supabase.auth.getSession();
              if (session?.access_token && mounted) {
                const params = new URLSearchParams();
                filteredSkills.forEach((skill) => params.append("skills", skill.trim().toLowerCase()));
                const response = await fetch(
                  `${import.meta.env.VITE_API_URL || "http://localhost:8000"}/practice/progress?${params}`,
                  { headers: { Authorization: `Bearer ${session.access_token}` } }
                );
                if (response.ok && mounted) {
                  const result = await response.json();
                  setSkillProgress(result.progress || {});
                }
              }
            } catch (progressError) {
              console.warn("Could not load skill practice progress:", progressError);
            }
          })();
        }

        // Sync filtered technical skills back to resume_data so database and downstream services stay clean
        if (parsedResume && Array.isArray(parsedResume.skills)) {
          const rawOriginal = parsedResume.skills;
          const isDifferent =
            filteredSkills.length !== rawOriginal.length ||
            filteredSkills.some((s, idx) => s !== rawOriginal[idx]);

          if (isDifferent) {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
              await supabase
                .from("resume_data")
                .update({
                  parsed_json: {
                    ...parsedResume,
                    skills: filteredSkills,
                  },
                })
                .eq("user_id", user.id);
            }
          }
        }
      } catch (err) {
        console.error(err);
        if (mounted) setError(err.message || "Failed to load resume.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadSkills();
    return () => {
      mounted = false;
    };
  }, []);
    const handleGraph = (skill) => {
      navigate(
        `/practice/skills/${encodeURIComponent(skill)}/knowledge-graph`
      );
    };

  const filteredSkills = skills.filter((skill) =>
    skill.toLowerCase().includes(search.trim().toLowerCase())
  );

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
            $ npx intervu --mode=skills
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
  if (skills.length === 0) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white gap-5 px-6">
        <div className="h-14 w-14 rounded-lg border border-white/10 bg-[#0a0a0a] flex items-center justify-center">
          <Terminal size={24} className="text-emerald-400" />
        </div>
        <p className="text-slate-400 text-center">
          No skills found in your resume.
        </p>
        <button
          onClick={() => navigate(-1)}
          className="rounded-lg bg-emerald-400 text-black font-semibold px-5 py-3 hover:bg-emerald-300 transition"
        >
          Go Back
        </button>
      </div>
    );
  }

  // ---------- Main state ----------
  return (
    <div className="min-h-screen bg-[#070A08] text-white relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 [background-image:radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />
      <div className="pointer-events-none absolute -right-40 top-0 h-[28rem] w-[28rem] rounded-full bg-emerald-400/[.06] blur-[120px]" />

      <div className="relative px-6 md:px-10 py-12 md:py-16 max-w-6xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 font-mono text-xs text-slate-500 hover:text-emerald-400 transition-colors mb-10"
        >
          <ArrowLeft size={14} />
          cd ..
        </button>

        <div className="mb-10 flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/[.06] px-3.5 py-1.5">
              <Code2 size={14} className="text-emerald-400" />
              <span className="font-mono text-xs tracking-wide text-emerald-300">YOUR STUDY LIBRARY <span className="text-emerald-400/50">/</span> {skills.length} TOPICS</span>
            </div>
            <h1 className="text-4xl font-black leading-tight tracking-tight md:text-5xl">Build confidence in<br className="hidden sm:block" /> <span className="text-emerald-400">every skill.</span></h1>
            <p className="mt-4 max-w-xl text-slate-400">Choose a topic to practice interview questions or explore its concept map.</p>
          </div>
          <label className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0d0b] px-4 py-3 text-slate-400 transition focus-within:border-emerald-400/40 sm:max-w-xs">
            <Search size={17} className="shrink-0 text-emerald-400/70" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a skill" className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600" />
          </label>
        </div>

        {filteredSkills.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSkills.map((skill, index) => {
              const progress = skillProgress[skill.trim().toLowerCase()];
              const visitedCount = progress?.visited_question_ids?.length || 0;
              const total = progress?.total_questions || 0;
              const percent = total ? Math.min(100, Math.round((visitedCount / total) * 100)) : 0;
              return (
              <article key={skill} className="group relative overflow-hidden rounded-2xl border border-white/[.09] bg-[#0a0d0b] p-5 transition duration-200 hover:-translate-y-1 hover:border-emerald-400/35 hover:bg-[#0c110e]">
                <div className="pointer-events-none absolute -right-8 -top-10 text-emerald-400/[.035] transition-transform duration-300 group-hover:scale-110"><Code2 size={150} strokeWidth={1} /></div>
                <div className="relative mb-8 flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[.08] text-emerald-400"><Code2 size={20} /></div>
                  <span className="font-mono text-[10px] tracking-widest text-slate-600">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <h2 className="relative min-h-14 text-xl font-semibold text-slate-100">{skill}</h2>
                <div className="relative mt-4">
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-slate-500">
                    <span>{total > 0 ? `${visitedCount} / ${total} visited` : "No questions visited yet"}</span>
                    {total > 0 && <span>{percent}%</span>}
                  </div>
                  <div
                    className="h-1 overflow-hidden rounded-full bg-white/[.07]"
                    role="progressbar"
                    aria-label={`${skill} questions visited`}
                    aria-valuemin={0}
                    aria-valuemax={total || 1}
                    aria-valuenow={visitedCount}
                  >
                    <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${percent}%` }} />
                  </div>
                </div>
                <div className="relative mt-5 flex gap-2 border-t border-white/[.07] pt-4">
                  <button onClick={() => navigate(`/practice/skills/${encodeURIComponent(skill)}`)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-3 py-2.5 text-sm font-semibold text-black transition hover:bg-emerald-300">{visitedCount ? "Continue practice" : "Practice"} <ChevronRight size={16} /></button>
                  <button onClick={() => handleGraph(skill)} aria-label={`Explore ${skill} concept map`} title="Explore concept map" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:border-emerald-400/30 hover:bg-emerald-400/[.06] hover:text-emerald-300"><Braces size={17} /><span className="hidden xl:inline">Map</span></button>
                </div>
              </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[.02] px-6 py-16 text-center">
            <Search size={22} className="mx-auto mb-3 text-slate-500" />
            <p className="text-slate-300">No skills match “{search}”.</p>
            <button onClick={() => setSearch("")} className="mt-3 text-sm text-emerald-400 hover:text-emerald-300">Clear search</button>
          </div>
        )}
      </div>
    </div>
  );
}
