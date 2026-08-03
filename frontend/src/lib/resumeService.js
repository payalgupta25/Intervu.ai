// lib/resumeService.js
import { supabase } from "./supabaseClient";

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