import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import PracticeSession, { PracticeNotice } from "../components/practice/PracticeSession";
import { supabase } from "../lib/supabaseClient";
import { saveResumeSectionQuestionBank } from "../lib/resumeService";
import { isSkillsHeading } from "../lib/resumeSkills";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function ResumeSectionPractice() {
  const { sectionName } = useParams();
  const navigate = useNavigate();
  // React Router decodes path parameters. Decoding again breaks literal percent signs.
  const section = sectionName || "";
  const [bank, setBank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveWarning, setSaveWarning] = useState("");

  useEffect(() => {
    if (isSkillsHeading(section)) return;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      setSaveWarning("");
      setBank(null);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Please sign in to practice your resume.");
        const response = await fetch(`${API}/practice/section`, {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: user.id, section_name: section, question_count: 20 }),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.detail || "Could not generate questions.");
        if (!Array.isArray(body.questions) || body.questions.length === 0) {
          throw new Error("No questions were returned for this section. Please try again.");
        }
        try {
          await saveResumeSectionQuestionBank(user.id, section, body);
        } catch (saveErr) {
          console.error("Could not save resume question bank to Supabase:", saveErr);
          setSaveWarning(`Questions loaded, but Supabase could not save this bank: ${saveErr.message}`);
        }
        setBank(body);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message || "Something went wrong.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [section]);

  const questions = useMemo(() => bank?.questions || [], [bank]);
  if (isSkillsHeading(section)) return <Navigate to="/practice/skills" replace />;
  if (loading) return <PracticeNotice loading title={`Preparing ${section} practice`} message="Loading saved questions or generating a set from your resume." />;
  if (error) return <PracticeNotice title="Could not prepare questions" message={error} onBack={() => navigate("/practice")} />;
  if (!questions.length) return <PracticeNotice title="No questions yet" message="No questions were returned for this section." onBack={() => navigate("/practice")} />;
  return <PracticeSession key={section} title={section} questions={questions} warning={saveWarning} onBack={() => navigate("/practice")} />;
}
