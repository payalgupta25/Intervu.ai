import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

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
        .single();

      if (error) {
        console.error(error);
        return;
      }

      setGithubUsername(data.github_username || "");
      setSelectedRoles(data.target_roles || []);
      const { data: resumeData } = await supabase
        .from("resume_metadata")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (resumeData) {
        setResume(resumeData);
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
      .update({
        github_username: githubUsername.trim(),
        target_roles: selectedRoles,
      })
      .eq("id", user.id);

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
        });

      if (dbError) {
        throw dbError;
      }

      // Trigger backend parsing
      const response = await fetch(
        `http://127.0.0.1:8000/parse-resume/${user.id}`,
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
        parsed: false,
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
      const { error: dbError } = await supabase
        .from("resume_metadata")
        .delete()
        .eq("user_id", user.id);

      if (dbError) {
        throw dbError;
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
    <div className="min-h-screen bg-black text-white px-8 py-12">
      <div className="max-w-4xl mx-auto">

        {/* Back Button */}
        <button
          onClick={() => navigate("/dashboard")}
          className="
            flex
            items-center
            gap-2
            text-zinc-400
            hover:text-green-400
            mb-8
            transition
          "
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        {/* Header */}
        <div className="mb-10">
          <h1 className="text-5xl font-bold">
            Your <span className="text-green-400">Profile</span>
          </h1>

          <p className="text-zinc-400 mt-3">
            Personalize your interview experience.
          </p>
        </div>

        {/* Card */}
        <div className="bg-zinc-950 border border-green-500/10 rounded-3xl p-8 space-y-8">

          {/* Full Name */}
          <div>
            <label className="block mb-2 text-zinc-300">
              Full Name
            </label>

            <input
              type="text"
              value={user.user_metadata.full_name || ""}
              disabled
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-500"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block mb-2 text-zinc-300">
              Email
            </label>

            <input
              type="text"
              value={user.email || ""}
              disabled
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-500"
            />
          </div>

          {/* Github */}
          <div>
            <label className="block mb-2 text-zinc-300">
              Github Username
            </label>

            <input
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="payalgupta07"
              className="
                w-full
                bg-zinc-900
                border
                border-zinc-800
                rounded-xl
                px-4
                py-3
                outline-none
                focus:border-green-400
              "
            />
          </div>

          {/* Roles */}
          <div>
            <h2 className="text-xl font-semibold mb-2">
              Target Roles
            </h2>

            <p className="text-sm text-zinc-500 mb-4">
              Select up to 3 roles.
            </p>

            <div className="grid md:grid-cols-3 gap-3">
              {TARGET_ROLES.map((role) => (
                <button
                  key={role}
                  onClick={() => toggleRole(role)}
                  className={`
                    rounded-xl
                    py-3
                    border
                    transition

                    ${
                      selectedRoles.includes(role)
                        ? "bg-green-400 text-black border-green-400"
                        : "border-zinc-800 hover:border-green-400"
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

            <h2 className="text-xl font-semibold mb-4">
              Resume
            </h2>

            {!resume ? (

              <div className="border border-dashed border-zinc-700 rounded-2xl p-8 text-center">

                <p className="text-zinc-400 mb-4">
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
                    inline-block
                    bg-green-400
                    text-black
                    px-6
                    py-3
                    rounded-xl
                    font-bold
                    cursor-pointer
                    hover:bg-green-300
                    transition
                  "
                >
                  {uploadingResume
                  ? "Uploading..."
                  : "Upload Resume"}
                </label>

              </div>

            ) : (

              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">

                <h3 className="font-semibold text-lg">
                  {resume.file_name}
                </h3>

                <p className="text-zinc-400 mt-2">
                  Uploaded on{" "}
                  {new Date(
                    resume.uploaded_at
                  ).toLocaleDateString()}
                </p>

                <div className="flex gap-4 mt-6">

                  <button
                  onClick={handleViewResume}
                    className="
                      px-5 py-2
                      rounded-xl
                      border border-green-400
                      text-green-400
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
                      px-5 py-2
                      rounded-xl
                      bg-green-400
                      text-black
                      cursor-pointer
                      hover:bg-green-300
                      transition
                    "
                  >
                    Replace
                  </label>

                  <button
                    onClick={handleDeleteResume}
                    className="
                      px-5 py-2
                      rounded-xl
                      bg-red-500/20
                      text-red-400
                      hover:bg-red-500/30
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
            className={`
              bg-green-400
              text-black
              font-bold
              px-8
              py-4
              rounded-2xl
              transition

              ${
                saving
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-green-300"
              }
            `}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>

        </div>
      </div>
    </div>
  );
}

