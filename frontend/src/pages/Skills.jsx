import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Code2, ChevronRight, Terminal, Braces } from "lucide-react";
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
    <div className="min-h-screen bg-black text-white relative">
      <div className="pointer-events-none fixed inset-0 [background-image:radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="relative px-6 md:px-10 py-14 max-w-6xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 font-mono text-xs text-slate-500 hover:text-emerald-400 transition-colors mb-10"
        >
          <ArrowLeft size={14} />
          cd ..
        </button>

        {/* eyebrow pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/[0.06] px-3.5 py-1.5 mb-6">
          <Code2 size={14} className="text-emerald-400" />
          <span className="font-mono text-xs text-emerald-300 tracking-wide">
            skills.json // {skills.length} entries
          </span>
        </div>

        <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-tight">
          Skill <span className="text-emerald-400">Knowledge Base</span>
        </h1>
        <p className="text-slate-400 mt-3 mb-12 max-w-xl">
          Select a skill to generate its interview knowledge base.
        </p>

        {/* grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {skills.map((skill) => (
            <button
              key={skill}
              onClick={() =>
                navigate(`/practice/skills/${encodeURIComponent(skill)}`)
              }
              className="group text-left rounded-xl border border-white/10 bg-[#0a0a0a] p-6 transition-all duration-200 hover:border-emerald-400/40 hover:-translate-y-1 flex flex-col"
            >
              <div className="flex items-start justify-between mb-8">
                <div className="h-11 w-11 rounded-lg bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Code2 size={20} className="text-emerald-400" />
                </div>
              </div>

              <h2 className="text-lg font-semibold">{skill}</h2>
              <p className="mt-2 text-sm text-slate-400 flex-1">
                Practice interview questions
              </p>
<div className="flex justify-between items-center mt-6">

  <span className="inline-flex items-center gap-1 font-medium text-emerald-400 text-sm">
    Start Practice
    <ChevronRight 
      size={16} 
      className="transition-transform group-hover:translate-x-1" 
    />
  </span>

  <span
    onClick={(e) => {
      e.stopPropagation();
      handleGraph(skill);
    }}
    className="p-2 rounded-lg  border border-white/10 hover:border-emerald-400/40 hover:bg-emerald-400/10 transition cursor-pointer"
    title="Open Knowledge Graph"
  >
    <Braces
      size={18}
      className="text-emerald-400 hover:text-emerald-400"
    />
  </span>

</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}