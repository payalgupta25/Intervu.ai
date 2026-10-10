import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabaseClient";
import { authRedirectUrl } from "../../lib/authRedirectUrl";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return toast.error("Email is required");

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: authRedirectUrl("/reset-password"),
      });
      if (error) {
        const rateLimited = error.status === 429 ||
          error.code === "over_email_send_rate_limit" ||
          error.message?.toLowerCase().includes("rate limit");
        return toast.error(rateLimited
          ? "Too many reset requests. Please wait before trying again."
          : "Unable to send the reset email. Please try again.");
      }
      setSent(true);
    } catch {
      toast.error("Unable to send the reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#070A08] px-4 font-mono-ui text-[#E8F5EE]">
      <section className="w-full max-w-lg rounded-md border border-[#1B6B4A]/60 bg-[#0A0F0B]/95 p-7 sm:p-9">
        <p className="mb-2 text-xs text-[#5C8A73]">session — password recovery</p>
        <h1 className="mb-2 text-xl text-[#33FF99]">reset password</h1>
        <p className="mb-6 text-sm text-[#8BA795]">Enter your account email and we’ll send a secure reset link.</p>
        {sent ? (
          <p role="status" className="text-sm text-[#33FF99]">If an account exists for that email, a password reset link is on its way.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block text-sm text-[#33FF99]" htmlFor="recovery-email">email:</label>
            <input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full border-b border-[#1B6B4A]/50 bg-transparent py-2 text-[#E8F5EE] outline-none focus:border-[#33FF99]" />
            <button disabled={loading} className="w-full rounded border border-[#33FF99]/40 bg-[#33FF99]/10 py-2.5 text-[#33FF99] disabled:opacity-50">
              {loading ? "./sending…" : "./send_reset_link"}
            </button>
          </form>
        )}
        <p className="mt-6 text-center text-xs text-[#5C8A73]"><Link to="/login" className="underline underline-offset-4 hover:text-[#33FF99]">back to login</Link></p>
      </section>
    </main>
  );
}
