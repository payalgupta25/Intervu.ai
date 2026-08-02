import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const TARGET_ROLES = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Software Engineer",
  "SDE",
  "AI Engineer",
  "ML Engineer",
  "Data Scientist",
  "Data Engineer",
  "DevOps Engineer",
  "Cloud Engineer",
  "Mobile Developer",
  "Product Engineer",
];

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [githubUsername, setGithubUsername] = useState("");
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [resume, setResume] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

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

      if (resumeData?.[0]) {
        setResume(resumeData[0]);
      }
    };

    loadProfile();
  }, []);

  const toggleRole = (role) => {
    if (selectedRoles.includes(role)) {
      setSelectedRoles(selectedRoles.filter((r) => r !== role));
      return;
    }

    if (selectedRoles.length >= 3) {
      return toast.error("Maximum 3 target roles allowed");
    }

    setSelectedRoles([...selectedRoles, role]);
  };

  const handleSave = async () => {
    if (
      githubUsername &&
      !/^[a-zA-Z0-9-]+$/.test(githubUsername)
    ) {
      return toast.error("Invalid Github username");
    }

    setSaving(true);

    const { error } = await supabase
      .from("profiles")
      .upsert({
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

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      return toast.error("Only PDF files are allowed");
    }

    if (file.size > 5 * 1024 * 1024) {
      return toast.error("Maximum file size is 5 MB");
    }

    setUploadingResume(true);

    try {
      const filePath = `${user.id}/resume.pdf`;

      // Upload to Storage
      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, file, {
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Save metadata
      const { error: dbError } = await supabase
        .from("resume_metadata")
        .upsert({
          user_id: user.id,
          file_name: file.name,
          storage_path: filePath,
          file_size: file.size,
          parsed: false,
        }, {
          onConflict: "user_id",
        });

      if (dbError) {
        throw dbError;
      }

      // Trigger backend parsing
      const response = await fetch(
        `${API_BASE}/parse-resume/${user.id}`,
        {
          method: "POST",
        }
      );
      
      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Resume parsing failed"
        );
      }

      // Update UI immediately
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

  const handleDeleteResume = async () => {
    if (!resume) return;

    const confirmDelete = window.confirm(
      "Are you sure you want to delete your resume?"
    );

    if (!confirmDelete) return;

    try {

      // Delete from Storage
      const { error: storageError } = await supabase.storage
        .from("resumes")
        .remove([resume.storage_path]);

      if (storageError) {
        throw storageError;
      }

      // Delete metadata
      const { error: metaError } = await supabase
        .from("resume_metadata")
        .delete()
        .eq("user_id", user.id);

      if (metaError) {
        throw metaError;
      }
      const { error: dataError } = await supabase
        .from("resume_data")
        .delete()
        .eq("user_id", user.id);

      if (dataError) {
        toast.error(dataError);
      }

      const { error: embError } = await supabase
        .from("resume_embeddings")
        .delete()
        .eq("user_id", user.id);

      if (embError) {
        throw embError;
      }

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

    const { data, error } = await supabase
      .storage
      .from("resumes")
      .createSignedUrl(
        resume.storage_path,
        60
      );

    if (error) {
      throw error;
    }

    window.open(
      data.signedUrl,
      "_blank"
    );

  } catch (error) {

    console.error(error);

    toast.error(
      "Could not open resume"
    );

  }

};

  if (!user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white">
        Loading...
      </div>
    );
  }

return (
  <div className="min-h-screen relative overflow-hidden bg-black text-white">

    {/* Background Effects */}
    <div className="absolute inset-0 overflow-hidden">

      <div
        className="
        absolute
        inset-0
        opacity-[0.04]
        bg-[linear-gradient(rgba(74,222,128,0.4)_1px,transparent_1px),linear-gradient(90deg,rgba(74,222,128,0.4)_1px,transparent_1px)]
        bg-[size:50px_50px]
        "
      />

      <div
        className="
        absolute
        top-20
        left-20
        h-96
        w-96
        rounded-full
        bg-green-500/10
        blur-[120px]
        animate-pulse
        "
      />

      <div
        className="
        absolute
        bottom-0
        right-0
        h-[500px]
        w-[500px]
        rounded-full
        bg-emerald-500/10
        blur-[150px]
        animate-pulse
        "
      />
    </div>

    <div className="relative z-10 px-6 py-10 lg:px-12">

      <div className="max-w-6xl mx-auto">

        {/* Back */}
        <button
          onClick={() => navigate("/dashboard")}
          className="
          flex
          items-center
          gap-2
          text-zinc-400
          hover:text-green-400
          transition
          mb-8
          "
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        {/* Header */}
        <div className="mb-12">

          <h1 className="text-6xl font-black tracking-tight">
            Profile{" "}
            <span className="text-green-400">
              Settings
            </span>
          </h1>

          <p className="text-zinc-400 mt-4 text-lg">
            Personalize your interview experience.
          </p>

        </div>

        {/* Top Section */}
        <div className="grid lg:grid-cols-[300px_1fr] gap-8">

          {/* Left Card */}
          <div
            className="
            backdrop-blur-2xl
            bg-white/[0.03]
            border
            border-green-500/20
            rounded-[32px]
            p-8
            h-fit
            shadow-[0_0_50px_rgba(74,222,128,0.08)]
            "
          >

            <div
              className="
              h-28
              w-28
              rounded-full
              mx-auto
              bg-gradient-to-br
              from-green-300
              to-green-600
              flex
              items-center
              justify-center
              text-4xl
              font-black
              text-black
              shadow-[0_0_40px_rgba(74,222,128,0.4)]
              "
            >
              {user?.user_metadata?.full_name?.[0] || "U"}
            </div>

            <h2 className="text-2xl font-bold text-center mt-6">
              {user?.user_metadata?.full_name}
            </h2>

            <p className="text-zinc-400 text-center mt-2 break-all">
              {user?.email}
            </p>

            <div className="mt-8">

              <div className="flex justify-between mb-2">
                <span className="text-zinc-400">
                  Profile Completion
                </span>

                <span className="text-green-400">
                  {selectedRoles.length * 25 + (githubUsername ? 25 : 0)}%
                </span>
              </div>

              <div className="h-3 bg-zinc-900 rounded-full overflow-hidden">

                <div
                  className="
                  h-full
                  bg-gradient-to-r
                  from-green-300
                  to-green-500
                  transition-all
                  duration-500
                  "
                  style={{
                    width: `${
                      selectedRoles.length * 25 +
                      (githubUsername ? 25 : 0)
                    }%`,
                  }}
                />

              </div>

            </div>

          </div>

          {/* Right */}
          <div
            className="
            backdrop-blur-2xl
            bg-white/[0.03]
            border
            border-green-500/20
            rounded-[32px]
            p-8
            shadow-[0_0_50px_rgba(74,222,128,0.08)]
            space-y-10
            "
          >

            {/* Name */}
            <div>

              <label className="block mb-3 text-zinc-300">
                Full Name
              </label>

              <input
                disabled
                value={user.user_metadata.full_name || ""}
                className="
                w-full
                bg-zinc-950
                border
                border-zinc-800
                rounded-2xl
                px-5
                py-4
                text-zinc-500
                "
              />

            </div>

            {/* Email */}
            <div>

              <label className="block mb-3 text-zinc-300">
                Email
              </label>

              <input
                disabled
                value={user.email || ""}
                className="
                w-full
                bg-zinc-950
                border
                border-zinc-800
                rounded-2xl
                px-5
                py-4
                text-zinc-500
                "
              />

            </div>

            {/* Github */}
            <div>

              <label className="block mb-3 text-zinc-300">
                Github Username
              </label>

              <div
                className="
                bg-zinc-950
                border
                border-green-500/20
                rounded-2xl
                flex
                items-center
                px-5
                py-4
                "
              >

                <span className="text-green-400 mr-3">
                  &gt;
                </span>

                <input
                  value={githubUsername}
                  onChange={(e) =>
                    setGithubUsername(e.target.value)
                  }
                  placeholder="payalgupta07"
                  className="
                  w-full
                  bg-transparent
                  outline-none
                  "
                />

              </div>

            </div>

            {/* Roles */}
            <div>

              <h2 className="text-2xl font-bold mb-2">
                Target Roles
              </h2>

              <p className="text-zinc-500 mb-6">
                Select up to 3 roles
              </p>

              <div className="grid md:grid-cols-3 gap-4">

                {TARGET_ROLES.map((role) => (

                  <button
                    key={role}
                    onClick={() => toggleRole(role)}
                    className={`
                    rounded-2xl
                    py-4
                    transition-all
                    duration-300
                    border

                    ${
                      selectedRoles.includes(role)
                        ? `
                        bg-green-400
                        text-black
                        border-green-400
                        shadow-[0_0_30px_rgba(74,222,128,0.4)]
                        `
                        : `
                        bg-zinc-950
                        border-zinc-800
                        hover:border-green-400
                        hover:-translate-y-1
                        `
                    }
                    `}
                  >
                    {role}
                  </button>

                ))}

              </div>

            </div>

            {/* Resume */}
            <div>

              <h2 className="text-2xl font-bold mb-6">
                Resume
              </h2>

              {!resume ? (

                <div
                  className="
                  border-2
                  border-dashed
                  border-green-500/20
                  rounded-3xl
                  p-10
                  text-center
                  bg-zinc-950/50
                  "
                >

                  <p className="text-zinc-400 mb-6">
                    No resume uploaded yet
                  </p>

                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    id="resume-upload"
                    onChange={handleResumeUpload}
                  />

                  <label
                    htmlFor="resume-upload"
                    className="
                    inline-flex
                    items-center
                    justify-center
                    px-8
                    py-4
                    rounded-2xl
                    bg-green-400
                    text-black
                    font-bold
                    cursor-pointer
                    hover:scale-105
                    transition
                    "
                  >
                    {uploadingResume
                      ? "Uploading..."
                      : "Upload Resume"}
                  </label>

                </div>

              ) : (

                <div
                  className="
                  bg-zinc-950
                  border
                  border-green-500/20
                  rounded-3xl
                  p-8
                  "
                >

                  <h3 className="text-xl font-bold">
                    {resume.file_name}
                  </h3>

                  <p className="text-zinc-400 mt-3">
                    Uploaded on{" "}
                    {new Date(
                      resume.uploaded_at
                    ).toLocaleDateString()}
                  </p>

                  <div className="flex gap-4 mt-8 flex-wrap">

                    <button
                      onClick={handleViewResume}
                      className="
                      px-6
                      py-3
                      rounded-2xl
                      border
                      border-green-400
                      text-green-400
                      hover:bg-green-400
                      hover:text-black
                      transition
                      "
                    >
                      View
                    </button>

                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      id="resume-replace"
                      onChange={handleResumeUpload}
                    />

                    <label
                      htmlFor="resume-replace"
                      className="
                      px-6
                      py-3
                      rounded-2xl
                      bg-green-400
                      text-black
                      cursor-pointer
                      hover:scale-105
                      transition
                      "
                    >
                      Replace
                    </label>

                    <button
                      onClick={handleDeleteResume}
                      className="
                      px-6
                      py-3
                      rounded-2xl
                      bg-red-500/10
                      text-red-400
                      hover:bg-red-500/20
                      transition
                      "
                    >
                      Delete
                    </button>

                  </div>

                </div>

              )}

            </div>

            {/* Save */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="
              w-full
              py-5
              rounded-3xl
              bg-gradient-to-r
              from-green-300
              to-green-500
              text-black
              font-black
              text-lg
              shadow-[0_0_40px_rgba(74,222,128,0.3)]
              hover:scale-[1.01]
              transition
              disabled:opacity-50
              disabled:cursor-not-allowed
              "
            >
              {saving
                ? "Saving..."
                : "Save Changes"}
            </button>

          </div>

        </div>

      </div>

    </div>

  </div>
);
}

