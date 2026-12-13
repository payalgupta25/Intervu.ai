import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Terminal } from "lucide-react";


export default function Signup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e?.preventDefault();

    if (!name.trim()) {
      return toast.error("Name is required");
    }

    if (!email.trim()) {
      return toast.error("Email is required");
    }

    if (password.length < 6) {
      return toast.error("Password must be at least 6 characters");
    }

    const normalizedEmail = email.trim().toLowerCase();

    setLoading(true);

    try {
      // Check if email already exists in profiles table
      const { data: existingProfiles, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", normalizedEmail)
        .limit(1);

      if (!checkError && existingProfiles && existingProfiles.length > 0) {
        setLoading(false);
        return toast.error("Email already exists");
      }

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: name.trim(),
          },
        },
      });

      setLoading(false);

      if (error) {
        if (
          error.message.toLowerCase().includes("already registered") ||
          error.message.toLowerCase().includes("already exists") ||
          error.message.toLowerCase().includes("user already exists")
        ) {
          return toast.error("Email already exists");
        }
        return toast.error(error.message);
      }

      // Handle Supabase email enumeration protection (identities is empty if user already exists)
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return toast.error("Email already exists");
      }

      if (!data?.session) {
        toast.success("Check your email to confirm your account.");
        navigate("/login");
        return;
      }

      toast.success("Account created!");
      navigate(`/dashboard`);
    } catch (err) {
      setLoading(false);
      toast.error(err?.message || "Failed to sign up");
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-x-clip bg-[#070A08] px-4 py-8 font-mono-ui sm:py-10">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap');
        .font-mono-ui { font-family: 'IBM Plex Mono', monospace; }

        @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
        .cursor-blink { animation: blink 1s step-end infinite; }

        @keyframes typeIn {
          from { opacity: 0; transform: translateY(3px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .line-1 { animation: typeIn 0.35s ease-out both 0.1s; }
        .line-2 { animation: typeIn 0.35s ease-out both 0.5s; }
        .line-3 { animation: typeIn 0.35s ease-out both 0.9s; }
        .line-4 { animation: typeIn 0.35s ease-out both 1.3s; }

        @keyframes scan {
          from { background-position: 0 0; }
          to { background-position: 0 -200px; }
        }
        .crt-scanlines {
          background-image: repeating-linear-gradient(
            to bottom,
            rgba(51,255,153,0.05) 0px,
            rgba(51,255,153,0.05) 1px,
            transparent 1px,
            transparent 3px
          );
          animation: scan 9s linear infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .cursor-blink, .line-1, .line-2, .line-3, .line-4, .crt-scanlines { animation: none !important; }
          .line-1, .line-2, .line-3, .line-4 { opacity: 1; transform: none; }
        }
      `}</style>

      {/* ambient phosphor glow */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1B6B4A]/20 blur-[160px]" />
      {/* CRT scanline texture */}
      <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative z-10 w-full max-w-lg">
        <div className="rounded-md border border-[#1B6B4A]/60 bg-[#0A0F0B]/95 shadow-[0_0_0_1px_rgba(51,255,153,0.05),0_30px_80px_-20px_rgba(0,0,0,0.8)]">
          {/* window chrome */}
          <div className="flex items-center gap-2 border-b border-[#1B6B4A]/40 px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B4A]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B4A]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#33FF99]/70" />
            <span className="ml-2 flex items-center gap-1.5 text-[#5C8A73] text-xs">
              <Terminal size={12} />
              session — signup
            </span>
          </div>

          <div className="px-6 py-8 sm:px-9 text-[13px] leading-6 sm:text-sm">
            {/* boot log */}
            <div className="space-y-1 text-[#5C8A73] mb-5">
              <p className="line-1">
                <span className="text-[#33FF99]">&gt;</span> provisioning new account...
                <span className="text-[#33FF99]"> [ok]</span>
              </p>
              <p className="line-4">
                <span className="text-[#33FF99]">&gt;</span> awaiting details
                <span className="cursor-blink text-[#33FF99]">_</span>
              </p>
            </div>

            <form onSubmit={handleSignup} className="space-y-4">
              <div className="flex items-center gap-2">
                <label htmlFor="name" className="shrink-0 text-[#33FF99]">
                  name:
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full flex-1 border-0 border-b border-[#1B6B4A]/50 bg-transparent py-1.5 text-[#E8F5EE] placeholder-[#3F5C4C] outline-none transition-colors focus:border-[#33FF99] focus-visible:outline-none"
                  style={{ caretColor: "#33FF99" }}
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="email" className="shrink-0 text-[#33FF99]">
                  email:
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full flex-1 border-0 border-b border-[#1B6B4A]/50 bg-transparent py-1.5 text-[#E8F5EE] placeholder-[#3F5C4C] outline-none transition-colors focus:border-[#33FF99] focus-visible:outline-none"
                  style={{ caretColor: "#33FF99" }}
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="password" className="shrink-0 text-[#33FF99]">
                  password:
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="•••••••••"
                  className="w-full flex-1 border-0 border-b border-[#1B6B4A]/50 bg-transparent py-1.5 text-[#E8F5EE] placeholder-[#3F5C4C] outline-none transition-colors focus:border-[#33FF99] focus-visible:outline-none"
                  style={{ caretColor: "#33FF99" }}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-6 w-full rounded border border-[#33FF99]/40 bg-[#33FF99]/10 py-2.5 text-[#33FF99] transition-colors hover:bg-[#33FF99]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#33FF99] disabled:opacity-50"
              >
                {loading ? (
                  <span>./creating_account<span className="cursor-blink">_</span></span>
                ) : (
                  <span>./signup</span>
                )}
              </button>
            </form>
          </div>

          <div className="border-t border-[#1B6B4A]/40 px-6 py-3.5 text-center text-xs sm:px-9">
            <span className="text-[#5C8A73]">already have an account? </span>
            <Link
              to="/login"
              className="text-[#33FF99] underline decoration-[#1B6B4A] underline-offset-4 hover:decoration-[#33FF99]"
            >
              ./login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
