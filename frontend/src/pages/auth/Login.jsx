import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Code2,
  Terminal,
  Brain,
  BriefcaseBusiness,
  Trophy,
  Rocket,
} from "lucide-react";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e?.preventDefault();

    if (!email.trim()) return toast.error("Email is required");
    if (!password) return toast.error("Password is required");

    const normalizedEmail = email.trim().toLowerCase();

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    setLoading(false);

    if (error) {
      const message = error.message.toLowerCase().includes("email not confirmed")
        ? "Please verify your email before logging in."
        : error.message.toLowerCase().includes("invalid login credentials")
        ? "Invalid email or password. If you just signed up, confirm your email first."
        : error.message;
      return toast.error(message);
    }

    toast.success("Welcome back!");
    navigate("/dashboard");
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-black flex items-center justify-center px-4">

      {/* Grid Background */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(rgba(34,197,94,0.15) 1px, transparent 1px),
            linear-gradient(to right, rgba(34,197,94,0.15) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      {/* Glow Effects */}
      <div className="absolute -top-20 -left-20 h-96 w-96 rounded-full bg-green-500/20 blur-[140px]" />
      <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-emerald-400/20 blur-[140px]" />

      {/* Floating Icons */}
      <Code2
        size={50}
        className="absolute top-24 left-40 text-green-400/30 animate-bounce"
      />

      <Terminal
        size={50}
        className="absolute top-40 right-38 text-green-300/30 animate-pulse"
      />

      <Brain
        size={50}
        className="absolute bottom-40 left-32 text-emerald-400/30 animate-bounce"
      />

      <BriefcaseBusiness
        size={50}
        className="absolute bottom-32 right-54 text-green-500/30 animate-pulse"
      />

      <Trophy
        size={50}
        className="absolute top-1/2 left-70 text-green-400/20 animate-bounce"
      />

      <Rocket
        size={50}
        className="absolute top-1/2 right-100 text-emerald-300/20 animate-pulse"
      />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-green-500/20 bg-zinc-950/80 backdrop-blur-xl p-8 shadow-[0_0_50px_rgba(34,197,94,0.15)]">

        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
            <Terminal className="text-green-400" size={40} />
          </div>

          <h1 className="text-4xl font-bold text-white">
            Welcome Back 🚀
          </h1>

          <p className="mt-3 text-zinc-400">
            Continue your coding & interview journey
          </p>
        </div>

        {/* Form */}
        <form className="space-y-5" onSubmit={handleLogin}>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-300">
              Email
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 outline-none transition focus:border-green-400 focus:ring-2 focus:ring-green-500/20"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-300">
              Password
            </label>

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 outline-none transition focus:border-green-400 focus:ring-2 focus:ring-green-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-green-400 to-emerald-500 py-3 font-bold text-black transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,197,94,0.5)]"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center text-zinc-400">
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="font-semibold text-green-400 transition hover:text-green-300"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
