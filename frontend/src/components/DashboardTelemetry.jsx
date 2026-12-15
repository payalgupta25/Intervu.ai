import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Code2,
  Cpu,
  FileCode2,
  GitBranch,
  Mic,
  Sparkles,
  Terminal,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { normalizeSkills } from "../lib/skillUtils";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const EXT_COLORS = {
  py: { label: "Python", color: "#34d399" },
  js: { label: "JavaScript", color: "#fbbf24" },
  jsx: { label: "React JSX", color: "#38bdf8" },
  ts: { label: "TypeScript", color: "#60a5fa" },
  tsx: { label: "React TSX", color: "#818cf8" },
  go: { label: "Go", color: "#2dd4bf" },
  rs: { label: "Rust", color: "#fb923c" },
  java: { label: "Java", color: "#f87171" },
  sql: { label: "SQL", color: "#a78bfa" },
  css: { label: "CSS", color: "#f472b6" },
  html: { label: "HTML", color: "#fb7185" },
};

function getRepoFiles(repo) {
  if (Array.isArray(repo?.analysis_data)) return repo.analysis_data;
  if (Array.isArray(repo?.analysis_data?.repository_deep_analysis)) {
    return repo.analysis_data.repository_deep_analysis;
  }
  return [];
}

function getRepoSlug(url) {
  return String(url || "")
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\/$/, "");
}

function SegmentedMeter({ percent, mastered }) {
  const segments = 10;
  const filled = percent > 0 ? Math.max(1, Math.round((percent / 100) * segments)) : 0;

  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {Array.from({ length: segments }).map((_, index) => {
        const active = index < filled;
        return (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-sm transition-all duration-300 ${
              active
                ? mastered
                  ? "bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.55)]"
                  : "bg-emerald-400/90 shadow-[0_0_6px_rgba(52,211,153,0.35)]"
                : "bg-white/[0.07]"
            }`}
          />
        );
      })}
    </div>
  );
}

function ReadinessGauge({ percent, visited, total }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="9"
        />
        <circle
          cx="64"
          cy="64"
          r={radius - 11}
          fill="none"
          stroke="rgba(52,211,153,0.12)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="url(#intervuGaugeGrad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-700 ease-out"
        />
        <defs>
          <linearGradient id="intervuGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-2xl font-bold tracking-tight text-white">
          {clamped}%
        </span>
        <span className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          {total > 0 ? `${visited}/${total} Qs` : "Ready"}
        </span>
      </div>
    </div>
  );
}

export default function DashboardTelemetry() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [resumeSkills, setResumeSkills] = useState([]);
  const [hasResume, setHasResume] = useState(false);
  const [progressMap, setProgressMap] = useState({});
  const [repos, setRepos] = useState([]);
  const [profile, setProfile] = useState({ github_username: "", target_roles: [] });
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    let mounted = true;

    async function loadTelemetry() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user || !mounted) {
          if (mounted) setLoading(false);
          return;
        }

        const userId = session.user.id;

        const [resumeRes, profileRes, repoRes, sessionRes, progressRes] =
          await Promise.allSettled([
            supabase
              .from("resume_data")
              .select("parsed_json")
              .eq("user_id", userId)
              .maybeSingle(),
            supabase
              .from("profiles")
              .select("github_username, target_roles")
              .eq("id", userId)
              .maybeSingle(),
            supabase
              .from("repo_analyses")
              .select("id, repo_url, analysis_data, created_at")
              .eq("user_id", userId)
              .order("created_at", { ascending: false }),
            supabase
              .from("interview_sessions")
              .select("id, domain, status, total_score, created_at")
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .limit(5),
            fetch(`${API_BASE}/practice/progress`, {
              headers: { Authorization: `Bearer ${session.access_token}` },
            }).then((res) => (res.ok ? res.json() : { progress: {} })),
          ]);

        if (!mounted) return;

        if (resumeRes.status === "fulfilled" && resumeRes.value?.data?.parsed_json) {
          const parsed = resumeRes.value.data.parsed_json;
          setHasResume(true);
          setResumeSkills(normalizeSkills(parsed?.skills, parsed?.technologies));
        }

        if (profileRes.status === "fulfilled" && profileRes.value?.data) {
          setProfile({
            github_username: profileRes.value.data.github_username || "",
            target_roles: Array.isArray(profileRes.value.data.target_roles)
              ? profileRes.value.data.target_roles
              : [],
          });
        }

        if (repoRes.status === "fulfilled" && Array.isArray(repoRes.value?.data)) {
          setRepos(repoRes.value.data);
        }

        if (sessionRes.status === "fulfilled" && Array.isArray(sessionRes.value?.data)) {
          setSessions(sessionRes.value.data);
        }

        if (progressRes.status === "fulfilled" && progressRes.value?.progress) {
          setProgressMap(progressRes.value.progress);
        }
      } catch (err) {
        console.warn("Could not load dashboard telemetry:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadTelemetry();
    return () => {
      mounted = false;
    };
  }, []);

  const skillRows = useMemo(() => {
    const byKey = new Map();

    resumeSkills.forEach((skill) => {
      const key = skill.trim().toLowerCase();
      if (!byKey.has(key)) byKey.set(key, skill);
    });

    Object.keys(progressMap).forEach((key) => {
      if (!byKey.has(key)) byKey.set(key, key);
    });

    return Array.from(byKey.entries())
      .map(([key, label]) => {
        const entry = progressMap[key];
        const visited = entry?.visited_question_ids?.length || 0;
        const total = entry?.total_questions || 0;
        const percent = total > 0 ? Math.min(100, Math.round((visited / total) * 100)) : 0;
        const mastered = total > 0 && visited >= total;
        return { key, label, visited, total, percent, mastered };
      })
      .sort((a, b) => {
        if (b.visited !== a.visited) return b.visited - a.visited;
        if (b.percent !== a.percent) return b.percent - a.percent;
        return a.label.localeCompare(b.label);
      });
  }, [resumeSkills, progressMap]);

  const skillSummary = useMemo(() => {
    const started = skillRows.filter((s) => s.visited > 0);
    const mastered = skillRows.filter((s) => s.mastered);
    const totalVisited = skillRows.reduce((acc, s) => acc + s.visited, 0);
    const totalBanked = skillRows.reduce((acc, s) => acc + (s.total || 0), 0);
    const coveragePct = totalBanked > 0 ? Math.round((totalVisited / totalBanked) * 100) : 0;
    return { started, mastered, totalVisited, totalBanked, coveragePct };
  }, [skillRows]);

  const repoSummary = useMemo(() => {
    const extCounts = {};
    const items = repos.map((repo) => {
      const files = getRepoFiles(repo);
      let qCount = 0;
      for (const file of files) {
        qCount += Array.isArray(file?.interview_questions)
          ? file.interview_questions.length
          : 0;
        const path = String(file?.file_path || "");
        const ext = path.includes(".") ? path.split(".").pop().toLowerCase() : "";
        if (ext && ext.length <= 5) {
          extCounts[ext] = (extCounts[ext] || 0) + 1;
        }
      }

      return {
        id: repo.id,
        slug: getRepoSlug(repo.repo_url),
        fileCount: files.length,
        questionCount: qCount,
        createdAt: repo.created_at,
      };
    });

    const totalFiles = items.reduce((acc, item) => acc + item.fileCount, 0);
    const totalQuestions = items.reduce((acc, item) => acc + item.questionCount, 0);
    const totalExt = Object.values(extCounts).reduce((a, b) => a + b, 0);
    const stackMix = Object.entries(extCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([ext, count]) => ({
        ext,
        count,
        pct: totalExt ? Math.max(6, Math.round((count / totalExt) * 100)) : 0,
        label: EXT_COLORS[ext]?.label || `.${ext}`,
        color: EXT_COLORS[ext]?.color || "#94a3b8",
      }));

    return { items, totalFiles, totalQuestions, stackMix };
  }, [repos]);

  const activeSkillsPreview = skillRows.slice(0, 5);
  const queuedSkills = skillRows.filter((s) => s.visited === 0);
  const latestSession = sessions[0] || null;
  const profileSignals = [
    { label: "Resume", ok: hasResume },
    { label: "GitHub", ok: Boolean(profile.github_username.trim()) },
    { label: "Roles", ok: profile.target_roles.length > 0 },
  ];

  return (
    <section
      aria-label="Preparation telemetry"
      className="relative z-10 px-6 pb-12 pt-2 sm:px-10"
    >
      {/* ── Section Header ── */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-1 font-mono text-[11px] text-emerald-300">
            <Activity size={12} className="text-emerald-400" />
            <span>intervu stats --live</span>
          </div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-zinc-400">
            Prep Telemetry
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
          <span className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1">
            {skillSummary.started.length}/{skillRows.length} skills active
          </span>
          <span className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1">
            {repos.length}/5 repos vaulted
          </span>
          <span className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1">
            {sessions.length} pro rounds
          </span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {["lg:col-span-3", "lg:col-span-5", "lg:col-span-4"].map((colClass, idx) => (
            <div
              key={idx}
              className={`h-72 animate-pulse rounded-2xl border border-emerald-500/10 bg-[#080B09] p-6 ${colClass}`}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {/* ── Main 3-Panel Telemetry Bento ── */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* PANEL 1: Coverage Gauge & Signal Matrix */}
            <div className="rounded-2xl border border-emerald-500/12 bg-[#080B09] p-6 lg:col-span-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                    Coverage
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    SYNCED
                  </span>
                </div>

                <div className="my-5 flex flex-col items-center">
                  <ReadinessGauge
                    percent={skillSummary.coveragePct}
                    visited={skillSummary.totalVisited}
                    total={skillSummary.totalBanked}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                    <p className="font-mono text-lg font-bold text-white">
                      {skillSummary.totalVisited}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Visited Qs
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                    <p className="font-mono text-lg font-bold text-emerald-300">
                      {skillSummary.mastered.length}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Completed
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-white/[0.06] pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Profile Signals
                  </span>
                  <Link
                    to="/profile"
                    className="font-mono text-[10px] text-emerald-400 hover:text-emerald-300"
                  >
                    configure →
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  {profileSignals.map((sig) => (
                    <span
                      key={sig.label}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[10px] ${
                        sig.ok
                          ? "border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-300"
                          : "border-white/[0.07] bg-white/[0.02] text-zinc-500"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          sig.ok ? "bg-emerald-400" : "bg-zinc-600"
                        }`}
                      />
                      {sig.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* PANEL 2: Skill & Language Progress Matrix */}
            <div className="rounded-2xl border border-emerald-500/12 bg-[#080B09] p-6 lg:col-span-5 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                      <Code2 size={16} />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Language & Skill Matrix
                      </h3>
                      <p className="font-mono text-[11px] text-zinc-500">
                        Click any topic to resume from your last question
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/practice/skills"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition hover:border-emerald-400/35 hover:text-emerald-300"
                  >
                    Library <ArrowUpRight size={12} />
                  </Link>
                </div>

                {activeSkillsPreview.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-5 py-10 text-center">
                    <Terminal size={22} className="mb-2.5 text-emerald-400/70" />
                    <p className="text-sm font-medium text-zinc-300">
                      No skills tracked yet
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-zinc-500">
                      Upload your resume to auto-extract languages & frameworks, or jump into a skill directly.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/profile")}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-semibold text-black transition hover:bg-emerald-300"
                    >
                      Upload Resume <ChevronRight size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activeSkillsPreview.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          navigate(`/practice/skills/${encodeURIComponent(item.label)}`)
                        }
                        className="group w-full rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-left transition-all hover:border-emerald-400/30 hover:bg-emerald-500/[0.05]"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-semibold text-zinc-100 group-hover:text-emerald-300">
                              {item.label}
                            </span>
                            {item.mastered ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                                <CheckCircle2 size={10} /> DONE
                              </span>
                            ) : item.visited > 0 ? (
                              <span className="rounded-md border border-cyan-400/25 bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                                RESUME
                              </span>
                            ) : (
                              <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-zinc-500">
                                QUEUED
                              </span>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                            <span className="text-zinc-400">
                              {item.total > 0
                                ? `${item.visited}/${item.total}`
                                : item.visited > 0
                                  ? `${item.visited} Qs`
                                  : "0 Qs"}
                            </span>
                            <span className="w-8 text-right text-emerald-400">
                              {item.percent}%
                            </span>
                          </div>
                        </div>

                        <SegmentedMeter percent={item.percent} mastered={item.mastered} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {queuedSkills.length > 0 && activeSkillsPreview.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-3">
                  <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Next up:
                  </span>
                  {queuedSkills.slice(0, 4).map((skill) => (
                    <button
                      key={skill.key}
                      type="button"
                      onClick={() =>
                        navigate(`/practice/skills/${encodeURIComponent(skill.label)}`)
                      }
                      className="rounded-md border border-white/[0.07] bg-white/[0.02] px-2 py-0.5 font-mono text-[11px] text-zinc-400 transition hover:border-emerald-400/30 hover:text-emerald-300"
                    >
                      {skill.label}
                    </button>
                  ))}
                  {queuedSkills.length > 4 && (
                    <Link
                      to="/practice/skills"
                      className="font-mono text-[11px] text-emerald-400/80 hover:text-emerald-300"
                    >
                      +{queuedSkills.length - 4} more
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* PANEL 3: Repo Analysis Vault & Codebase Stack DNA */}
            <div className="rounded-2xl border border-emerald-500/12 bg-[#080B09] p-6 lg:col-span-4 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                      <GitBranch size={16} />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white">Repo Vault</h3>
                      <p className="font-mono text-[11px] text-zinc-500">
                        {repoSummary.totalFiles} files · {repoSummary.totalQuestions} Qs indexed
                      </p>
                    </div>
                  </div>

                  {/* 5-slot LED quota indicator */}
                  <div className="flex items-center gap-1" title={`${repos.length} of 5 repo slots used`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-2.5 w-2 rounded-sm ${
                          i < repos.length
                            ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]"
                            : "bg-white/[0.08]"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Stack DNA proportional bar */}
                {repoSummary.stackMix.length > 0 && (
                  <div className="mb-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      <span className="flex items-center gap-1.5">
                        <Cpu size={11} className="text-emerald-400" />
                        Codebase Stack DNA
                      </span>
                      <span>{repoSummary.totalFiles} files</span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
                      {repoSummary.stackMix.map((item) => (
                        <div
                          key={item.ext}
                          style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                          title={`${item.label}: ${item.count} files`}
                          className="h-full border-r border-[#080B09] last:border-r-0"
                        />
                      ))}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
                      {repoSummary.stackMix.map((item) => (
                        <span
                          key={item.ext}
                          className="inline-flex items-center gap-1.5 font-mono text-[10px] text-zinc-400"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.label}
                          <span className="text-zinc-600">{item.count}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {repoSummary.items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-5 py-9 text-center">
                    <FileCode2 size={22} className="mb-2.5 text-emerald-400/70" />
                    <p className="text-sm font-medium text-zinc-300">
                      Vault is empty
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Analyze a public GitHub repo to generate file-by-file architecture questions.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/repoanalyzer")}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-400/10 px-3.5 py-2 font-mono text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/20"
                    >
                      Analyze Repo <ChevronRight size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {repoSummary.items.slice(0, 3).map((repo) => (
                      <div
                        key={repo.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 transition hover:border-emerald-400/25"
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate font-mono text-xs font-semibold text-zinc-200"
                            title={repo.slug}
                          >
                            {repo.slug}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                            {repo.fileCount} files · {repo.questionCount} questions
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/repo-interview/${repo.id}`)}
                          className="shrink-0 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-400 hover:text-black"
                        >
                          Practice
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                <span className="font-mono text-[10px] text-zinc-500">
                  {repos.length}/5 slots occupied
                </span>
                <Link
                  to="/repoanalyzer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 hover:text-emerald-300"
                >
                  Open Vault <ArrowUpRight size={12} />
                </Link>
              </div>
            </div>
          </div>

          {/* ── Bottom Strip: Voice Mock Telemetry & Target Roles ── */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/[0.07] bg-[#080B09]/90 px-5 py-4 md:grid-cols-2 md:items-center">
            <div className="flex items-center justify-between gap-4 md:border-r md:border-white/[0.07] md:pr-6">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
                  <Mic size={16} />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                    <span>Pro Voice Interviews</span>
                    <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                      {sessions.length} SESSIONS
                    </span>
                  </p>
                  {latestSession ? (
                    <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
                      Latest:{" "}
                      <span className="text-zinc-300">
                        {Array.isArray(latestSession.domain)
                          ? latestSession.domain.join(", ")
                          : latestSession.domain || "General"}
                      </span>{" "}
                      · {latestSession.status}
                      {latestSession.total_score != null
                        ? ` · Score ${latestSession.total_score}`
                        : ""}
                    </p>
                  ) : (
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                      No voice rounds completed yet — test adaptive follow-ups
                    </p>
                  )}
                </div>
              </div>

              <Link
                to="/pro"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 font-mono text-xs font-medium text-amber-200 transition hover:bg-amber-400/20"
              >
                <Sparkles size={13} />
                Start Round
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 md:pl-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Target Focus:
                </span>
                {profile.target_roles.length > 0 ? (
                  profile.target_roles.slice(0, 3).map((role) => (
                    <span
                      key={role}
                      className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-2.5 py-1 text-xs font-medium text-emerald-300"
                    >
                      {role}
                    </span>
                  ))
                ) : (
                  <span className="font-mono text-xs text-zinc-500">
                    No target roles selected
                  </span>
                )}
              </div>

              <Link
                to="/profile"
                className="font-mono text-[11px] text-zinc-400 hover:text-emerald-300"
              >
                Edit profile →
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
