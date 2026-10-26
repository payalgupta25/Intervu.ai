import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import toast from "react-hot-toast";
import { ArrowLeft, UploadCloud, FileText, Eye, RefreshCw, Trash2, Check, Save } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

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

/* Sample opener shown in the live preview. Purely illustrative. */
const sampleQuestion = (role, hasGithub, hasResume) => {
  if (!role) return null;
  if (hasGithub && hasResume)
    return `Pick one repo you're proudest of. If a ${role} interviewer asked you to rebuild it in a week, what would you cut first?`;
  if (hasGithub)
    return `Pick one of your repos. What would break first if 10,000 people used it tomorrow?`;
  if (hasResume)
    return `Your resume lists a project you led. What was the hardest trade-off you made, and would you make it again?`;
  return `Tell me about a ${role} problem you solved where your first approach failed.`;
};

const serif = { fontFamily: "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif" };

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.returnTo === "/practice" ? "/practice" : "/dashboard";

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
    if (saving || uploadingResume) return;
    if (returnTo === "/practice" && !resume?.parsed) {
      return toast.error("Upload and successfully parse your resume before continuing to practice.");
    }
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
    navigate(returnTo, { replace: true });
  };

  const parseUploadedResume = async (userId) => {
    setUploadingResume(true);
    setResume((current) => current ? { ...current, parse_error: null } : current);
    try {
      const response = await fetch(`${API_BASE}/parse-resume/${userId}`, { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Resume parsing failed. Please try again.");
      }

      setResume((current) => current ? { ...current, parsed: true, parse_error: null } : current);
      toast.success("Resume parsed successfully!");
    } catch (error) {
      console.error(error);
      setResume((current) => current ? { ...current, parsed: false, parse_error: error.message } : current);
      toast.error(error.message || "Resume parsing failed");
    } finally {
      setUploadingResume(false);
    }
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

      const uploadedResume = {
        file_name: file.name,
        storage_path: filePath,
        file_size: file.size,
        uploaded_at: new Date().toISOString(),
        parsed: false,
        parse_error: null,
      };
      // Show the uploaded file and parsing state immediately, without waiting
      // for the backend/LLM request to finish.
      setResume(uploadedResume);
      await parseUploadedResume(user.id);
    } catch (error) {
      console.error(error);
      toast.error(error.message);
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
      <div className="min-h-screen bg-[#07090B] flex items-center justify-center text-green-400 font-mono">
        <span className="animate-pulse">&gt; loading profile_</span>
      </div>
    );
  }

  const fullName = user.user_metadata?.full_name || "";
  const firstName = fullName.split(" ")[0] || "there";
  const ghValid = !!githubUsername.trim() && /^[a-zA-Z0-9-]+$/.test(githubUsername.trim());
  const hasRoles = selectedRoles.length > 0;
  const hasResume = !!resume;
  const signals = [ghValid, hasRoles, hasResume];
  const lit = signals.filter(Boolean).length;
  const question = sampleQuestion(selectedRoles[0], ghValid, hasResume);

  /* inline "blank" used inside the sentences */
  const Status = ({ ok, children }) => (
    <span className={ok ? "text-green-300" : "text-zinc-500"}>{children}</span>
  );

  return (
    <div className="min-h-screen bg-[#07090B] text-zinc-100 selection:bg-green-400 selection:text-black">
      <div className="mx-auto max-w-6xl px-5 py-8 lg:px-10">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-zinc-500 hover:text-green-400 transition font-mono text-sm mb-14"
        >
          <ArrowLeft size={16} /> cd ../dashboard
        </button>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_400px] gap-14 items-start">
          {/* ───────── LEFT: the briefing, written as sentences ───────── */}
          <main className="pb-28">
            <h1 style={serif} className="text-4xl md:text-6xl leading-[1.08] font-medium tracking-tight">
              Brief your interviewer, {firstName}.
            </h1>
            <p className="mt-5 text-zinc-400 max-w-md">
              Three lines is all it takes. Fill them in and the preview on the right
              shows what your interviewer will know before it asks anything.
            </p>

            {/* Line 1 — GitHub */}
            <section className="mt-16 border-l-2 border-green-400/60 pl-6 md:pl-8">
              <p style={serif} className="text-2xl md:text-3xl leading-relaxed">
                <Status ok={ghValid}>My code lives at</Status>{" "}
                <span className="font-mono text-lg md:text-xl text-zinc-500">github.com/</span>
                <input
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="username"
                  aria-label="GitHub username"
                  className="w-44 md:w-56 bg-transparent border-b border-dashed border-zinc-600 focus:border-green-400 focus:border-solid outline-none font-mono text-lg md:text-xl text-green-300 placeholder:text-zinc-700 pb-0.5"
                />
              </p>
              <p className="text-sm text-zinc-500 mt-3 max-w-md">
                Your public repos become the source of questions about code you actually wrote.
              </p>
            </section>

            {/* Line 2 — Roles */}
            <section className="mt-14 border-l-2 border-green-400/60 pl-6 md:pl-8">
              <p style={serif} className="text-2xl md:text-3xl leading-relaxed">
                <Status ok={hasRoles}>I'm interviewing for</Status>{" "}
                {hasRoles ? (
                  <span className="text-green-300 underline decoration-green-400/40 underline-offset-4">
                    {selectedRoles.join(", ")}
                  </span>
                ) : (
                  <span className="text-zinc-600">pick up to three below</span>
                )}
              </p>

              <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Target roles">
                {TARGET_ROLES.map(({ name, icon }) => {
                  const on = selectedRoles.includes(name);
                  return (
                    <button
                      key={name}
                      onClick={() => toggleRole(name)}
                      aria-pressed={on}
                      className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-400 ${
                        on
                          ? "bg-green-400 text-black border-green-400 font-semibold"
                          : "border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
                      }`}
                    >
                      <span aria-hidden>{icon}</span>
                      {name}
                      {on && <Check size={14} strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
              <p className="text-sm text-zinc-500 mt-3">{selectedRoles.length} of 3 chosen</p>
            </section>

            {/* Line 3 — Resume */}
            <section className="mt-14 border-l-2 border-green-400/60 pl-6 md:pl-8">
              <p style={serif} className="text-2xl md:text-3xl leading-relaxed">
                <Status ok={hasResume}>
                  {hasResume ? "My resume is on file." : "My resume is still missing."}
                </Status>
              </p>

              {!resume ? (
                <>
                  <input type="file" accept=".pdf" className="hidden" id="resume-upload" onChange={handleResumeUpload} />
                  <label
                    htmlFor="resume-upload"
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    className={`mt-6 flex items-center gap-5 cursor-pointer rounded-md border border-dashed p-5 transition-colors max-w-xl ${
                      dragging ? "border-green-400 bg-green-400/10" : "border-zinc-700 hover:border-green-400/70"
                    }`}
                  >
                    <UploadCloud className="text-green-400 shrink-0" size={28} />
                    <span>
                      <span className="block font-semibold">
                        {uploadingResume ? "Uploading and parsing…" : "Drop a PDF here, or click to choose one"}
                      </span>
                      <span className="block text-sm text-zinc-500 mt-0.5">
                        PDF only, up to 5 MB. We read it to build your question bank.
                      </span>
                    </span>
                  </label>
                </>
              ) : (
                <div className="mt-6 max-w-xl rounded-md border border-zinc-800 bg-zinc-900/40 p-5">
                  <div className="flex items-start gap-4">
                    <FileText className="text-green-400 shrink-0 mt-0.5" size={24} />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{resume.file_name}</p>
                      <p className="text-sm text-zinc-500 mt-0.5">
                        Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}
                        {resume.file_size ? `, ${Math.round(resume.file_size / 1024)} KB` : ""}
                      </p>
                      <p className={`text-sm mt-2 flex items-center gap-2 ${resume.parsed ? "text-green-300" : resume.parse_error ? "text-red-300" : "text-amber-300"}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${resume.parsed ? "bg-green-400" : resume.parse_error ? "bg-red-400" : "bg-amber-400 animate-pulse"}`} />
                        {resume.parsed ? "Ready for practice" : resume.parse_error ? "Couldn’t read this resume" : uploadingResume ? "Uploading and parsing…" : "Not parsed yet"}
                      </p>
                      {resume.parse_error && <p className="mt-1 text-xs leading-5 text-red-300/80">{resume.parse_error}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-5">
                    <button onClick={handleViewResume} className="flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-700 text-sm hover:border-green-400 hover:text-green-300 transition-colors">
                      <Eye size={15} /> View
                    </button>
                    {!resume.parsed && (
                      <button onClick={() => parseUploadedResume(user.id)} disabled={uploadingResume} className="flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-700 text-sm hover:border-green-400 hover:text-green-300 transition-colors disabled:opacity-50">
                        <RefreshCw size={15} className={uploadingResume ? "animate-spin" : ""} />
                        {uploadingResume ? "Parsing…" : "Retry parsing"}
                      </button>
                    )}
                    <input type="file" accept=".pdf" className="hidden" id="resume-replace" onChange={handleResumeUpload} />
                    <label htmlFor="resume-replace" className="flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-700 text-sm cursor-pointer hover:border-green-400 hover:text-green-300 transition-colors">
                      <RefreshCw size={15} className={uploadingResume ? "animate-spin" : ""} />
                      {uploadingResume ? "Uploading…" : "Replace"}
                    </label>
                    <button onClick={handleDeleteResume} className="flex items-center gap-2 px-4 py-2 rounded-md text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </div>
              )}
            </section>
          </main>

          {/* ───────── RIGHT: what the interviewer sees ───────── */}
          <aside className="lg:sticky lg:top-8">
            <div className="rounded-lg border border-zinc-800 bg-[#0B0F0D] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 text-xs font-mono text-zinc-500">
                <span>interviewer / briefing.log</span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" /> live
                </span>
              </div>

              <div className="p-5 font-mono text-[13px] leading-7">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-11 w-11 rounded-full bg-green-400 text-black font-black flex items-center justify-center overflow-hidden shrink-0">
                    {ghValid ? (
                      <img
                        src={`https://github.com/${githubUsername.trim()}.png?size=96`}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                    ) : (
                      (fullName?.[0] || "U").toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 font-sans">
                    <p className="font-semibold truncate">{fullName || "Your Name"}</p>
                    <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                  </div>
                </div>

                <p><span className="text-zinc-600">repos&nbsp;&nbsp;</span> {ghValid ? <span className="text-green-300">github.com/{githubUsername.trim()}</span> : <span className="text-zinc-600">not linked</span>}</p>
                <p><span className="text-zinc-600">roles&nbsp;&nbsp;</span> {hasRoles ? <span className="text-green-300">{selectedRoles.join(" | ")}</span> : <span className="text-zinc-600">none chosen</span>}</p>
                <p><span className="text-zinc-600">resume</span> {hasResume ? <span className={resume.parsed ? "text-green-300" : "text-amber-300"}>{resume.parsed ? "parsed" : "parsing…"}</span> : <span className="text-zinc-600">missing</span>}</p>

                <div className="mt-5 pt-4 border-t border-zinc-800">
                  <p className="text-zinc-500 text-xs">Sample opening question</p>
                  {question ? (
                    <p className="mt-2 text-zinc-100 font-sans text-[15px] leading-relaxed">
                      “{question}”
                    </p>
                  ) : (
                    <p className="mt-2 text-zinc-600">
                      Choose a target role to see a sample<span className="animate-pulse">_</span>
                    </p>
                  )}
                </div>
              </div>

              {/* readiness: three signals, not a score */}
              <div className="px-5 pb-5">
                <div className="flex gap-1.5">
                  {signals.map((on, i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${on ? "bg-green-400" : "bg-zinc-800"}`} />
                  ))}
                </div>
                <p className="text-xs text-zinc-500 mt-2">
                  {lit === 3
                    ? "Your interviewer has everything it needs."
                    : `${lit} of 3 ready. ${3 - lit} more and your questions get specific.`}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Save bar */}
      <div className="fixed bottom-0 inset-x-0 border-t border-zinc-800 bg-[#07090B]/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-5 lg:px-10 py-3 flex items-center justify-between gap-4">
          <p className="text-sm text-zinc-500 hidden sm:block">Changes to GitHub and roles apply once you save.</p>
          <button
            onClick={handleSave}
            disabled={saving || uploadingResume}
            className="ml-auto flex items-center gap-2 rounded-md bg-green-400 text-black font-bold px-6 py-2.5 hover:bg-green-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-300"
          >
            <Save size={16} />
            {saving ? "Saving…" : uploadingResume ? "Processing resume…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
