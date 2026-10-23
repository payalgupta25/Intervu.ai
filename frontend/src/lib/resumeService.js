// lib/resumeService.js
import { supabase } from "./supabaseClient";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function getParsedResume() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("User not logged in.");

  const { data, error } = await supabase
    .from("resume_data")
    .select("parsed_json")
    .eq("user_id", user.id)
    .maybeSingle(); // won't throw when there's no row

  if (error) throw error;
  if (!data) return null; // caller decides how to handle "no resume yet"

  return data.parsed_json;
}

export async function getResumeCategories() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("User not logged in.");

  // Most visits to Resume Practice happen before a resume has been uploaded.
  // Check that case directly so an empty resume does not depend on the API
  // server being up just to show the upload prompt.
  const { data: resume, error: resumeError } = await supabase
    .from("resume_data")
    .select("parsed_json")
    .eq("user_id", user.id)
    .maybeSingle();

  if (resumeError) throw resumeError;
  if (!resume) return [];

  let response;
  try {
    response = await fetch(`${API}/practice/categories/${encodeURIComponent(user.id)}`);
  } catch {
    throw new Error("Resume practice is temporarily unavailable. Please make sure the backend server is running and try again.");
  }
  const body = await response.json().catch(() => ({}));
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(body.detail || "Could not load resume categories.");
  const categories = body.categories;

  if (!Array.isArray(categories)) {
    console.error("Invalid categories response:", body);
    throw new Error("Invalid resume categories returned by server.");
  }

  return categories;
}

export async function saveResumeSectionQuestionBank(userId, sectionName, questionBank) {
  if (!questionBank?.resume_fingerprint || !Array.isArray(questionBank.questions)) {
    throw new Error("The question service did not return a cache key for this bank.");
  }

  const sectionKey = String(sectionName).trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const { error } = await supabase.from("resume_section_question_banks").upsert({
    user_id: userId,
    section_key: sectionKey,
    section_name: questionBank.section || sectionName,
    resume_fingerprint: questionBank.resume_fingerprint,
    question_bank: questionBank,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,section_key,resume_fingerprint" });

  if (error) throw error;
}
