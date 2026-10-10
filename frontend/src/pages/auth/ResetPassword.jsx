import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../../lib/supabaseClient";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setReady(Boolean(data.session));
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setReady(true);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    if (password !== confirmPassword) return toast.error("Passwords do not match");

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return toast.error(error.message);

      toast.success("Password updated. Please log in with your new password.");
      await supabase.auth.signOut();
      navigate("/login", { replace: true });
    } catch {
      toast.error("Unable to update your password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#070A08] px-4 font-mono-ui text-[#E8F5EE]">
      <section className="w-full max-w-lg rounded-md border border-[#1B6B4A]/60 bg-[#0A0F0B]/95 p-7 sm:p-9">
        <p className="mb-2 text-xs text-[#5C8A73]">session — password recovery</p>
        <h1 className="mb-2 text-xl text-[#33FF99]">choose a new password</h1>
        {!ready ? (
          <div className="text-sm text-[#8BA795]">{window.location.hash || window.location.search ? "Verifying your recovery link…" : "This reset link is invalid or expired."} <Link to="/forgot-password" className="text-[#33FF99] underline">Request another link</Link></div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block text-sm text-[#33FF99]" htmlFor="new-password">new password:</label>
            <input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full border-b border-[#1B6B4A]/50 bg-transparent py-2 outline-none focus:border-[#33FF99]" />
            <label className="block text-sm text-[#33FF99]" htmlFor="confirm-password">confirm password:</label>
            <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full border-b border-[#1B6B4A]/50 bg-transparent py-2 outline-none focus:border-[#33FF99]" />
            <button disabled={loading} className="w-full rounded border border-[#33FF99]/40 bg-[#33FF99]/10 py-2.5 text-[#33FF99] disabled:opacity-50">{loading ? "./updating…" : "./update_password"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
