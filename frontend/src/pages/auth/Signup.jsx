// import { useState } from "react";
// import { supabase } from "../../lib/supabaseClient";
// import { useNavigate, Link } from "react-router-dom";
// import toast from "react-hot-toast";
// import {
//   UserPlus,
//   Code2,
//   Terminal,
//   Brain,
//   BriefcaseBusiness,
//   Trophy,
//   Rocket,
// } from "lucide-react";

// export default function Signup() {
//   const navigate = useNavigate();

//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [loading, setLoading] = useState(false);

//   const handleSignup = async (e) => {
//     e?.preventDefault();

//     if (!name.trim()) {
//       return toast.error("Name is required");
//     }

//     if (!email.trim()) {
//       return toast.error("Email is required");
//     }

//     if (password.length < 6) {
//       return toast.error("Password must be at least 6 characters");
//     }

//     const normalizedEmail = email.trim().toLowerCase();

//     setLoading(true);

//     const { data, error } = await supabase.auth.signUp({
//       email: normalizedEmail,
//       password,
//       options: {
//         emailRedirectTo: `${window.location.origin}/login`,
//         data: {
//           full_name: name.trim(),
//         },
//       },
//     });

//     setLoading(false);

//     if (error) return toast.error(error.message);

//     if(!data.session){
//       toast.success("Check your email to confirm your account.");
//       navigate("/login");
//       return;
//     }

//     toast.success("Account created!");
//     navigate("/dashboard");
//   };

//   return (
//     <div className="relative min-h-screen overflow-hidden bg-black flex items-center justify-center px-4">

//       {/* Grid Background */}
//       <div
//         className="absolute inset-0 opacity-10"
//         style={{
//           backgroundImage: `
//             linear-gradient(rgba(34,197,94,0.15) 1px, transparent 1px),
//             linear-gradient(to right, rgba(34,197,94,0.15) 1px, transparent 1px)
//           `,
//           backgroundSize: "40px 40px",
//         }}
//       />

//       {/* Green Glows */}
//       <div className="absolute -top-20 -left-20 h-96 w-96 rounded-full bg-green-500/20 blur-[140px]" />
//       <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-emerald-400/20 blur-[140px]" />

//       {/* Floating Icons */}
//       <Code2
//         size={50}
//         className="absolute top-24 left-70 text-green-400/30 animate-bounce"
//       />

//       <Terminal
//         size={50}
//         className="absolute top-40 right-78 text-green-300/30 animate-pulse"
//       />

//       <Brain
//         size={50}
//         className="absolute bottom-40 left-82 text-emerald-400/30 animate-bounce"
//       />

//       <BriefcaseBusiness
//         size={50}
//         className="absolute bottom-32 right-74 text-green-500/30 animate-pulse"
//       />

//       <Trophy
//         size={50}
//         className="absolute top-1/2 left-40 text-green-400/20 animate-bounce"
//       />

//       <Rocket
//         size={50}
//         className="absolute top-1/2 right-30 text-emerald-300/20 animate-pulse"
//       />

//       {/* Signup Card */}
//       <div className="relative z-10 w-full max-w-md rounded-3xl border border-green-500/20 bg-zinc-950/80 backdrop-blur-xl p-8 shadow-[0_0_50px_rgba(34,197,94,0.15)]">

//         {/* Header */}
//         <div className="mb-8 text-center">
//           <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
//             <UserPlus className="text-green-400" size={40} />
//           </div>

//           <h1 className="text-4xl font-bold text-white">
//             Join The Grind 🚀
//           </h1>

//           <p className="mt-3 text-zinc-400">
//             Build skills, crack interviews, land your dream job
//           </p>
//         </div>

//         {/* Form */}
//         <form className="space-y-5" onSubmit={handleSignup}>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-zinc-300">
//               Full Name
//             </label>

//             <input
//               type="text"
//               placeholder="Payal Gupta"
//               value={name}
//               onChange={(e) => setName(e.target.value)}
//               className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 outline-none transition focus:border-green-400 focus:ring-2 focus:ring-green-500/20"
//             />
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-zinc-300">
//               Email
//             </label>

//             <input
//               type="email"
//               placeholder="you@example.com"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 outline-none transition focus:border-green-400 focus:ring-2 focus:ring-green-500/20"
//             />
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium text-zinc-300">
//               Password
//             </label>

//             <input
//               type="password"
//               placeholder="Create a strong password"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//               className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 outline-none transition focus:border-green-400 focus:ring-2 focus:ring-green-500/20"
//             />
//           </div>

//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full rounded-xl bg-gradient-to-r from-green-400 to-emerald-500 py-3 font-bold text-black transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,197,94,0.5)]"
//           >
//             {loading ? "Creating account..." : "Begin Your Journey →"}
//           </button>
//         </form>

//         {/* Footer */}
//         <div className="mt-6 text-center text-zinc-400">
//           Already have an account?{" "}
//           <Link
//             to="/login"
//             className="font-semibold text-green-400 transition hover:text-green-300"
//           >
//             Login
//           </Link>
//         </div>
//       </div>
//     </div>
//   );
// }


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

    if (error) return toast.error(error.message);

    if (!data.session) {
      toast.success("Check your email to confirm your account.");
      navigate("/login");
      return;
    }

    toast.success("Account created!");
    navigate("/dashboard");
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#070A08] px-4 py-10 overflow-hidden font-mono-ui">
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
              session — signup — 80x24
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
                  placeholder="Payal Gupta"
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