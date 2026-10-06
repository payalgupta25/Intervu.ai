import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import toast from "react-hot-toast";
import {
  ArrowLeft, ArrowDown, FileText, UploadCloud, Eye, RefreshCw,
  Trash2, Check, Sparkles, Target, Save,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const TARGET_ROLES = [
  { name: "Frontend Developer", icon: "🎨" },
  { name: "Backend Developer", icon: "⚙️" },
  { name: "Full Stack Developer", icon: "🧩" },
  { name: "Software Engineer", icon: "💻" },
  { name: "SDE", icon: "🚀" },
  { name: "AI Engineer", icon: "🤖" },
  { name: "ML Engineer", icon: "🧠" },
  { name: "Data Scientist", icon: "📊" },
  { name: "Data Engineer", icon: "🛠️" },
  { name: "DevOps Engineer", icon: "♾️" },
  { name: "Cloud Engineer", icon: "☁️" },
  { name: "Mobile Developer", icon: "📱" },
  { name: "Product Engineer", icon: "🎯" },
];

const RANKS = [
  { min: 0, label: "Rookie", emoji: "🌱", color: "text-zinc-300" },
  { min: 30, label: "Rising Star", emoji: "⚡", color: "text-cyan-300" },
  { min: 60, label: "Almost There", emoji: "🔥", color: "text-violet-300" },
  { min: 100, label: "Interview Ready", emoji: "🚀", color: "text-green-300" },
];

/* Terminal-style card shell */
function Panel({ tag, title, hint, children }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-[#0D0D14]/80 backdrop-blur-xl overflow-hidden shadow-[0_0_60px_rgba(124,58,237,0.07)] hover:border-green-400/30 transition-colors">
      <div className="flex items-center gap-2 px-5 py-3 bg-[#121218] border-b border-white/5">
        <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
        <span className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
        <span className="h-3 w-3 rounded-full bg-[#28C840]" />
        <span className="ml-auto font-mono text-xs text-zinc-500">{tag}</span>
      </div>
      <div className="p-6 md:p-8">
        <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
        {hint && <p className="text-zinc-500 text-sm mt-1 mb-6">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [githubUsername, setGithubUsername] = useState("");
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [resume, setResume] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUser(user);

      const { data, error } = await supabase
        .from("profiles")
        .select("github_username, target_roles")
        .eq("id", user.id)
        .limit(1);

      if (error) {
        console.error(error);
        return;
      }

      const profile = data?.[0];
      setGithubUsername(profile?.github_username || "");
      setSelectedRoles(profile?.target_roles || []);

      const { data: resumeData } = await supabase
        .from("resume_metadata")
        .select("*")
        .eq("user_id", user.id)
        .order("uploaded_at", { ascending: false })
        .limit(1);

      if (resumeData?.[0]) setResume(resumeData[0]);
    };
    loadProfile();
  }, []);

  const toggleRole = (role) => {
    if (selectedRoles.includes(role)) {
      setSelectedRoles(selectedRoles.filter((r) => r !== role));
      return;
    }
    if (selectedRoles.length >= 3) return toast.error("Maximum 3 target roles allowed");
    setSelectedRoles([...selectedRoles, role]);
  };

  const handleSave = async () => {
    if (githubUsername && !/^[a-zA-Z0-9-]+$/.test(githubUsername)) {
      return toast.error("Invalid Github username");
    }
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      github_username: githubUsername.trim(),
      target_roles: selectedRoles,
    });
    setSaving(false);

    if (error) {
      console.error(error);
      return toast.error("Failed to save profile");
    }
    toast.success("Profile updated successfully!");
  };

  const processResume = async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf") return toast.error("Only PDF files are allowed");
    if (file.size > 5 * 1024 * 1024) return toast.error("Maximum file size is 5 MB");

    setUploadingResume(true);
    try {
      const filePath = `${user.id}/resume.pdf`;

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from("resume_metadata")
        .upsert(
          { user_id: user.id, file_name: file.name, storage_path: filePath, file_size: file.size, parsed: false },
          { onConflict: "user_id" }
        );
      if (dbError) throw dbError;

      const response = await fetch(`${API_BASE}/parse-resume/${user.id}`, { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Resume parsing failed");

      setResume({
        file_name: file.name,
        storage_path: filePath,
        file_size: file.size,
        uploaded_at: new Date().toISOString(),
        parsed: true,
      });
      toast.success("Resume uploaded successfully!");
    } catch (error) {
      console.error(error);
      toast.error(error.message);
    } finally {
      setUploadingResume(false);
    }
  };

  const handleResumeUpload = (e) => {
    processResume(e.target.files[0]);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    processResume(e.dataTransfer.files[0]);
  };

  const handleDeleteResume = async () => {
    if (!resume) return;
    if (!window.confirm("Are you sure you want to delete your resume?")) return;

    try {
      const { error: storageError } = await supabase.storage.from("resumes").remove([resume.storage_path]);
      if (storageError) throw storageError;

      const { error: metaError } = await supabase.from("resume_metadata").delete().eq("user_id", user.id);
      if (metaError) throw metaError;

      const { error: dataError } = await supabase.from("resume_data").delete().eq("user_id", user.id);
      if (dataError) toast.error(dataError.message);

      const { error: embError } = await supabase.from("resume_embeddings").delete().eq("user_id", user.id);
      if (embError) throw embError;

      setResume(null);
      toast.success("Resume deleted successfully!");
    } catch (error) {
      console.error(error);
      toast.error(error.message);
    }
  };

  const handleViewResume = async () => {
    if (!resume) return;
    try {
      const { data, error } = await supabase.storage.from("resumes").createSignedUrl(resume.storage_path, 60);
      if (error) throw error;
      window.open(data.signedUrl, "_blank");
    } catch (error) {
      console.error(error);
      toast.error("Could not open resume");
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#06060A] flex items-center justify-center text-green-400 font-mono">
        <span className="animate-pulse">&gt; loading profile_</span>
      </div>
    );
  }

  const fullName = user.user_metadata?.full_name || "";
  const firstName = fullName.split(" ")[0] || "there";

  /* Quests drive completion: github 30 + roles 30 + resume 40 */
  const quests = [
    { label: "Link your GitHub", done: !!githubUsername.trim(), xp: 30 },
    { label: "Pick target roles", done: selectedRoles.length > 0, xp: 30 },
    { label: "Upload your resume", done: !!resume, xp: 40 },
  ];
  const pct = quests.reduce((s, q) => s + (q.done ? q.xp : 0), 0);
  const rank = [...RANKS].reverse().find((r) => pct >= r.min);

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#06060A] text-white">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 opacity-[0.05] bg-[linear-gradient(rgba(74,222,128,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(74,222,128,0.5)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,black,transparent)]" />
        <div className="absolute top-10 left-10 h-96 w-96 rounded-full bg-green-500/10 blur-[120px] animate-pulse" />
        <div className="absolute top-1/3 right-0 h-[420px] w-[420px] rounded-full bg-violet-600/10 blur-[140px] animate-pulse" />
        <div className="absolute bottom-0 left-1/3 h-[380px] w-[380px] rounded-full bg-cyan-500/10 blur-[140px] animate-pulse" />
      </div>

      <div className="relative z-10 px-5 py-10 lg:px-12">
        <div className="max-w-6xl mx-auto">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-zinc-400 hover:text-green-400 transition mb-8 font-mono text-sm"
          >
            <ArrowLeft size={16} /> cd ../dashboard
          </button>

          {/* Header */}
          <header className="mb-10">
            <p className="font-mono text-sm text-green-400 mb-3">
              <span className="text-zinc-600">~/profile</span> $ whoami
            </p>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-[1.05]">
              Hey,{" "}
              <span className="bg-gradient-to-r from-green-300 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
                {firstName}
              </span>{" "}
              <span className="inline-block animate-bounce">👋</span>
            </h1>
            <p className="text-zinc-400 mt-4 text-lg max-w-xl">
              Tune your profile and your AI interviewer gets sharper with every question it asks.
            </p>
          </header>

          <div className="grid lg:grid-cols-[340px_1fr] gap-8 items-start">
            {/* ── Identity card ── */}
            <aside className="lg:sticky lg:top-8 rounded-3xl border border-green-400/20 bg-[#0D0D14]/80 backdrop-blur-xl p-8 shadow-[0_0_60px_rgba(74,222,128,0.08)]">
              <div className="relative h-32 w-32 mx-auto">
                <div className="absolute -inset-1 rounded-full bg-[conic-gradient(from_0deg,#4ade80,#06b6d4,#7c3aed,#4ade80)] animate-[spin_6s_linear_infinite] blur-[2px]" />
                <div className="relative h-full w-full rounded-full bg-[#06060A] p-1">
                  {githubUsername && /^[a-zA-Z0-9-]+$/.test(githubUsername) ? (
                    <img
                      src={`https://github.com/${githubUsername}.png?size=200`}
                      alt=""
                      className="h-full w-full rounded-full object-cover"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  ) : null}
                  <div className="absolute inset-1 -z-0 rounded-full bg-gradient-to-br from-green-300 to-green-600 flex items-center justify-center text-5xl font-black text-black">
                    {fullName?.[0] || "U"}
                  </div>
                  {githubUsername && (
                    <img
                      src={`https://github.com/${githubUsername}.png?size=200`}
                      alt=""
                      className="absolute inset-1 h-[calc(100%-8px)] w-[calc(100%-8px)] rounded-full object-cover"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  )}
                </div>
              </div>

              <h2 className="text-2xl font-extrabold text-center mt-6">{fullName || "Your Name"}</h2>
              <p className="text-zinc-500 text-center text-sm mt-1 break-all font-mono">{user.email}</p>

              <div className={`mt-5 mx-auto w-fit px-4 py-1.5 rounded-full border border-white/10 bg-white/5 text-sm font-bold ${rank.color}`}>
                {rank.emoji} {rank.label}
              </div>

              {/* XP bar */}
              <div className="mt-8">
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-zinc-500">PROFILE XP</span>
                  <span className="text-green-400">{pct}/100</span>
                </div>
                <div className="h-3 rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-green-300 via-cyan-300 to-violet-400 transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Quests */}
              <ul className="mt-6 space-y-3">
                {quests.map((q) => (
                  <li key={q.label} className="flex items-center gap-3 text-sm">
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center border transition ${
                        q.done ? "bg-green-400 border-green-400 text-black" : "border-zinc-700 text-transparent"
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <span className={q.done ? "text-zinc-500 line-through" : "text-zinc-200"}>{q.label}</span>
                    <span className="ml-auto font-mono text-xs text-zinc-600">+{q.xp}</span>
                  </li>
                ))}
              </ul>

              {pct === 100 && (
                <p className="mt-6 text-center text-sm text-green-300 flex items-center justify-center gap-2">
                  <Sparkles size={16} /> All set. Go crush that interview!
                </p>
              )}
            </aside>

            {/* ── Settings ── */}
            <div className="space-y-6">
              {/* Github */}
              <Panel tag="01 // github.config" title="Connect your code" hint="We analyze your repos to ask questions about code you actually wrote.">
                <div className="flex items-center rounded-2xl border border-white/10 bg-black/40 focus-within:border-green-400/60 focus-within:shadow-[0_0_30px_rgba(74,222,128,0.15)] transition overflow-hidden">
                  <span className="pl-5 pr-2 text-zinc-500 flex items-center gap-2 font-mono text-sm">
                    <ArrowDown size={18} className="text-green-400" /> github.com/
                  </span>
                  <input
                    value={githubUsername}
                    onChange={(e) => setGithubUsername(e.target.value)}
                    placeholder="payalgupta07"
                    className="w-full bg-transparent outline-none py-4 pr-5 font-mono"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4 mt-5">
                  {[["Full Name", fullName], ["Email", user.email]].map(([l, v]) => (
                    <div key={l}>
                      <label className="block mb-2 text-xs font-mono text-zinc-500 uppercase tracking-wider">{l}</label>
                      <input disabled value={v || ""} className="w-full bg-black/30 border border-white/5 rounded-xl px-4 py-3 text-zinc-500 text-sm" />
                    </div>
                  ))}
                </div>
              </Panel>

              {/* Roles */}
              <Panel tag="02 // target_roles[]" title="Choose your path" hint="Pick up to 3. Your interview questions will be tailored to them.">
                <div className="flex items-center gap-2 mb-5 font-mono text-xs text-zinc-500">
                  <Target size={14} className="text-green-400" />
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={`h-2.5 w-2.5 rounded-full transition ${i < selectedRoles.length ? "bg-green-400 shadow-[0_0_10px_#4ade80]" : "bg-zinc-800"}`}
                    />
                  ))}
                  <span>{selectedRoles.length}/3 selected</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {TARGET_ROLES.map(({ name, icon }) => {
                    const on = selectedRoles.includes(name);
                    return (
                      <button
                        key={name}
                        onClick={() => toggleRole(name)}
                        className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
                          on
                            ? "bg-green-400 text-black border-green-400 shadow-[0_0_28px_rgba(74,222,128,0.45)] scale-105"
                            : "bg-black/40 border-white/10 text-zinc-300 hover:border-green-400/60 hover:-translate-y-0.5"
                        }`}
                      >
                        <span>{icon}</span>
                        {name}
                        {on && <Check size={14} strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              </Panel>

              {/* Resume */}
              <Panel tag="03 // resume.pdf" title="Your resume" hint="PDF only, up to 5 MB. Our AI reads it to build your personal question bank.">
                {!resume ? (
                  <>
                    <input type="file" accept=".pdf" className="hidden" id="resume-upload" onChange={handleResumeUpload} />
                    <label
                      htmlFor="resume-upload"
                      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={handleDrop}
                      className={`flex flex-col items-center justify-center text-center cursor-pointer rounded-2xl border-2 border-dashed p-10 transition-all ${
                        dragging
                          ? "border-green-400 bg-green-400/10 scale-[1.01]"
                          : "border-green-400/25 bg-black/30 hover:border-green-400/60 hover:bg-green-400/5"
                      }`}
                    >
                      <div className="h-16 w-16 rounded-2xl bg-green-400/10 border border-green-400/30 flex items-center justify-center mb-4 animate-bounce">
                        <UploadCloud className="text-green-400" size={30} />
                      </div>
                      <p className="font-bold text-lg">
                        {uploadingResume ? "Uploading & parsing…" : "Drop your resume here"}
                      </p>
                      <p className="text-zinc-500 text-sm mt-1">
                        {uploadingResume ? "Hang tight, the AI is reading it" : "or click to browse"}
                      </p>
                    </label>
                  </>
                ) : (
                  <div className="rounded-2xl border border-green-400/20 bg-black/40 p-6">
                    <div className="flex items-start gap-4">
                      <div className="h-14 w-14 shrink-0 rounded-xl bg-green-400/10 border border-green-400/30 flex items-center justify-center">
                        <FileText className="text-green-400" size={26} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold truncate">{resume.file_name}</h3>
                        <p className="text-zinc-500 text-sm mt-1">
                          Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}
                          {resume.file_size ? ` · ${Math.round(resume.file_size / 1024)} KB` : ""}
                        </p>
                        <span className={`inline-flex items-center gap-1.5 mt-3 text-xs font-mono px-3 py-1 rounded-full border ${
                          resume.parsed
                            ? "text-green-300 border-green-400/30 bg-green-400/10"
                            : "text-amber-300 border-amber-400/30 bg-amber-400/10"
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${resume.parsed ? "bg-green-400" : "bg-amber-400 animate-pulse"}`} />
                          {resume.parsed ? "parsed by AI" : "parsing…"}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-6 flex-wrap">
                      <button onClick={handleViewResume} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-green-400/60 text-green-400 hover:bg-green-400 hover:text-black transition font-semibold text-sm">
                        <Eye size={16} /> View
                      </button>
                      <input type="file" accept=".pdf" className="hidden" id="resume-replace" onChange={handleResumeUpload} />
                      <label htmlFor="resume-replace" className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-400 text-black font-semibold text-sm cursor-pointer hover:scale-105 transition">
                        <RefreshCw size={16} className={uploadingResume ? "animate-spin" : ""} />
                        {uploadingResume ? "Uploading…" : "Replace"}
                      </label>
                      <button onClick={handleDeleteResume} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition font-semibold text-sm">
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </div>
                )}
              </Panel>

              {/* Save */}
              <button
                onClick={handleSave}
                disabled={saving}
                className="group w-full flex items-center justify-center gap-3 py-5 rounded-2xl bg-gradient-to-r from-green-300 via-green-400 to-cyan-400 text-black font-black text-lg shadow-[0_0_50px_rgba(74,222,128,0.3)] hover:shadow-[0_0_70px_rgba(74,222,128,0.5)] hover:-translate-y-0.5 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save size={20} className="group-hover:rotate-12 transition" />
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}