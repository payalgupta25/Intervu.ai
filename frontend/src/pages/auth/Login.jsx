// // import { useState } from "react";
// // import { supabase } from "../../lib/supabaseClient";
// // import { useNavigate, Link } from "react-router-dom";
// // import toast from "react-hot-toast";
// // import {
// //   Code2,
// //   Terminal,
// //   Brain,
// //   BriefcaseBusiness,
// //   Trophy,
// //   Rocket,
// // } from "lucide-react";

// // export default function Login() {
// //   const navigate = useNavigate();

// //   const [email, setEmail] = useState("");
// //   const [password, setPassword] = useState("");
// //   const [loading, setLoading] = useState(false);

// //   const handleLogin = async (e) => {
// //     e?.preventDefault();

// //     if (!email.trim()) return toast.error("Email is required");
// //     if (!password) return toast.error("Password is required");

// //     const normalizedEmail = email.trim().toLowerCase();

// //     setLoading(true);

// //     const { error } = await supabase.auth.signInWithPassword({
// //       email: normalizedEmail,
// //       password,
// //     });

// //     setLoading(false);

// //     if (error) {
// //       const message = error.message.toLowerCase().includes("email not confirmed")
// //         ? "Please verify your email before logging in."
// //         : error.message.toLowerCase().includes("invalid login credentials")
// //         ? "Invalid email or password. If you just signed up, confirm your email first."
// //         : error.message;
// //       return toast.error(message);
// //     }

// //     toast.success("Welcome back!");
// //     navigate("/dashboard");
// //   };

// //   return (
// //     <div className="relative min-h-screen overflow-hidden bg-black flex items-center justify-center px-4">

// //       {/* Grid Background */}
// //       <div
// //         className="absolute inset-0 opacity-10"
// //         style={{
// //           backgroundImage: `
// //             linear-gradient(rgba(34,197,94,0.15) 1px, transparent 1px),
// //             linear-gradient(to right, rgba(34,197,94,0.15) 1px, transparent 1px)
// //           `,
// //           backgroundSize: "40px 40px",
// //         }}
// //       />

// //       {/* Glow Effects */}
// //       <div className="absolute -top-20 -left-20 h-96 w-96 rounded-full bg-green-500/20 blur-[140px]" />
// //       <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-emerald-400/20 blur-[140px]" />

// //       {/* Floating Icons */}
// //       <Code2
// //         size={50}
// //         className="absolute top-24 left-40 text-green-400/30 animate-bounce"
// //       />

// //       <Terminal
// //         size={50}
// //         className="absolute top-40 right-38 text-green-300/30 animate-pulse"
// //       />

// //       <Brain
// //         size={50}
// //         className="absolute bottom-40 left-32 text-emerald-400/30 animate-bounce"
// //       />

// //       <BriefcaseBusiness
// //         size={50}
// //         className="absolute bottom-32 right-54 text-green-500/30 animate-pulse"
// //       />

// //       <Trophy
// //         size={50}
// //         className="absolute top-1/2 left-70 text-green-400/20 animate-bounce"
// //       />

// //       <Rocket
// //         size={50}
// //         className="absolute top-1/2 right-100 text-emerald-300/20 animate-pulse"
// //       />

// //       {/* Login Card */}
// //       <div className="relative z-10 w-full max-w-md rounded-3xl border border-green-500/20 bg-zinc-950/80 backdrop-blur-xl p-8 shadow-[0_0_50px_rgba(34,197,94,0.15)]">

// //         {/* Logo */}
// //         <div className="mb-8 text-center">
// //           <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
// //             <Terminal className="text-green-400" size={40} />
// //           </div>

// //           <h1 className="text-4xl font-bold text-white">
// //             Welcome Back 🚀
// //           </h1>

// //           <p className="mt-3 text-zinc-400">
// //             Continue your coding & interview journey
// //           </p>
// //         </div>

// //         {/* Form */}
// //         <form className="space-y-5" onSubmit={handleLogin}>

// //           <div>
// //             <label className="mb-2 block text-sm font-medium text-zinc-300">
// //               Email
// //             </label>

// //             <input
// //               type="email"
// //               placeholder="Enter your email"
// //               value={email}
// //               onChange={(e) => setEmail(e.target.value)}
// //               className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 outline-none transition focus:border-green-400 focus:ring-2 focus:ring-green-500/20"
// //             />
// //           </div>

// //           <div>
// //             <label className="mb-2 block text-sm font-medium text-zinc-300">
// //               Password
// //             </label>

// //             <input
// //               type="password"
// //               placeholder="Enter your password"
// //               value={password}
// //               onChange={(e) => setPassword(e.target.value)}
// //               className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-500 outline-none transition focus:border-green-400 focus:ring-2 focus:ring-green-500/20"
// //             />
// //           </div>

// //           <button
// //             type="submit"
// //             disabled={loading}
// //             className="w-full rounded-xl bg-gradient-to-r from-green-400 to-emerald-500 py-3 font-bold text-black transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,197,94,0.5)]"
// //           >
// //             {loading ? "Logging in..." : "Login"}
// //           </button>
// //         </form>

// //         {/* Footer */}
// //         <div className="mt-6 text-center text-zinc-400">
// //           Don't have an account?{" "}
// //           <Link
// //             to="/signup"
// //             className="font-semibold text-green-400 transition hover:text-green-300"
// //           >
// //             Create Account
// //           </Link>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // }


// import { useState } from "react";
// import { supabase } from "../../lib/supabaseClient";
// import { useNavigate, Link } from "react-router-dom";
// import toast from "react-hot-toast";
// import { Terminal } from "lucide-react";

// export default function Login() {
//   const navigate = useNavigate();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [loading, setLoading] = useState(false);

//   const handleLogin = async (e) => {
//     e?.preventDefault();

//     if (!email.trim()) return toast.error("Email is required");
//     if (!password) return toast.error("Password is required");

//     const normalizedEmail = email.trim().toLowerCase();

//     setLoading(true);

//     const { error } = await supabase.auth.signInWithPassword({
//       email: normalizedEmail,
//       password,
//     });

//     setLoading(false);

//     if (error) {
//       const message = error.message.toLowerCase().includes("email not confirmed")
//         ? "Please verify your email before logging in."
//         : error.message.toLowerCase().includes("invalid login credentials")
//         ? "Invalid email or password. If you just signed up, confirm your email first."
//         : error.message;
//       return toast.error(message);
//     }

//     toast.success("Welcome back!");
//     navigate("/dashboard");
//   };

//   return (
//     <div className="relative min-h-screen w-full flex items-center justify-center bg-[#070A08] px-4 py-10 overflow-hidden font-mono-ui">
//       <style>{`
//         @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap');
//         .font-mono-ui { font-family: 'IBM Plex Mono', monospace; }

//         @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
//         .cursor-blink { animation: blink 1s step-end infinite; }

//         @keyframes typeIn {
//           from { opacity: 0; transform: translateY(3px); }
//           to { opacity: 1; transform: translateY(0); }
//         }
//         .line-1 { animation: typeIn 0.35s ease-out both 0.1s; }
//         .line-2 { animation: typeIn 0.35s ease-out both 0.5s; }
//         .line-3 { animation: typeIn 0.35s ease-out both 0.9s; }

//         @keyframes scan {
//           from { background-position: 0 0; }
//           to { background-position: 0 -200px; }
//         }
//         .crt-scanlines {
//           background-image: repeating-linear-gradient(
//             to bottom,
//             rgba(51,255,153,0.05) 0px,
//             rgba(51,255,153,0.05) 1px,
//             transparent 1px,
//             transparent 3px
//           );
//           animation: scan 9s linear infinite;
//         }

//         @media (prefers-reduced-motion: reduce) {
//           .cursor-blink, .line-1, .line-2, .line-3, .crt-scanlines { animation: none !important; }
//           .line-1, .line-2, .line-3 { opacity: 1; transform: none; }
//         }
//       `}</style>

//       {/* ambient phosphor glow */}
//       <div className="pointer-events-none absolute top-1/2 left-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1B6B4A]/20 blur-[160px]" />
//       {/* CRT scanline texture */}
//       <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-60" />

//       <div className="relative z-10 w-full max-w-lg">
//         <div className="rounded-md border border-[#1B6B4A]/60 bg-[#0A0F0B]/95 shadow-[0_0_0_1px_rgba(51,255,153,0.05),0_30px_80px_-20px_rgba(0,0,0,0.8)]">
//           {/* window chrome */}
//           <div className="flex items-center gap-2 border-b border-[#1B6B4A]/40 px-4 py-2.5">
//             <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B4A]" />
//             <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B4A]" />
//             <span className="h-2.5 w-2.5 rounded-full bg-[#33FF99]/70" />
//             <span className="ml-2 flex items-center gap-1.5 text-[#5C8A73] text-xs">
//               <Terminal size={12} />
//               session — auth — 80x24
//             </span>
//           </div>

//           <div className="px-6 py-8 sm:px-9 text-[13px] leading-6 sm:text-sm">
//             {/* boot log */}
//             <div className="space-y-1 text-[#5C8A73] mb-5">
//               <p className="line-1">
//                 <span className="text-[#33FF99]">&gt;</span> initializing session...
//                 <span className="text-[#33FF99]"> [ok]</span>
//               </p>
//               <p className="line-3">
//                 <span className="text-[#33FF99]">&gt;</span> awaiting credentials
//                 <span className="cursor-blink text-[#33FF99]">_</span>
//               </p>
//             </div>

//             <form onSubmit={handleLogin} className="space-y-4">
//               <div className="flex items-center gap-2">
//                 <label htmlFor="email" className="shrink-0 text-[#33FF99]">
//                   login:
//                 </label>
//                 <input
//                   id="email"
//                   type="email"
//                   autoComplete="email"
//                   autoFocus
//                   value={email}
//                   onChange={(e) => setEmail(e.target.value)}
//                   placeholder="you@example.com"
//                   className="w-full flex-1 border-0 border-b border-[#1B6B4A]/50 bg-transparent py-1.5 text-[#E8F5EE] placeholder-[#3F5C4C] outline-none transition-colors focus:border-[#33FF99] focus-visible:outline-none"
//                   style={{ caretColor: "#33FF99" }}
//                 />
//               </div>

//               <div className="flex items-center gap-2">
//                 <label htmlFor="password" className="shrink-0 text-[#33FF99]">
//                   password:
//                 </label>
//                 <input
//                   id="password"
//                   type="password"
//                   autoComplete="current-password"
//                   value={password}
//                   onChange={(e) => setPassword(e.target.value)}
//                   placeholder="••••••••"
//                   className="w-full flex-1 border-0 border-b border-[#1B6B4A]/50 bg-transparent py-1.5 text-[#E8F5EE] placeholder-[#3F5C4C] outline-none transition-colors focus:border-[#33FF99] focus-visible:outline-none"
//                   style={{ caretColor: "#33FF99" }}
//                 />
//               </div>

//               <button
//                 type="submit"
//                 disabled={loading}
//                 className="mt-6 w-full rounded border border-[#33FF99]/40 bg-[#33FF99]/10 py-2.5 text-[#33FF99] transition-colors hover:bg-[#33FF99]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#33FF99] disabled:opacity-50"
//               >
//                 {loading ? (
//                   <span>./authenticating<span className="cursor-blink">_</span></span>
//                 ) : (
//                   <span>./login</span>
//                 )}
//               </button>
//             </form>
//           </div>

//           <div className="border-t border-[#1B6B4A]/40 px-6 py-3.5 text-center text-xs sm:px-9">
//             <span className="text-[#5C8A73]">no account? </span>
//             <Link
//               to="/signup"
//               className="text-[#33FF99] underline decoration-[#1B6B4A] underline-offset-4 hover:decoration-[#33FF99]"
//             >
//                ./signup
//             </Link>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Terminal, Eye, EyeOff } from "lucide-react"; // <-- Added Eye and EyeOff

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // <-- Added state for toggle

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
          .cursor-blink, .line-1, .line-2, .line-3, .crt-scanlines { animation: none !important; }
          .line-1, .line-2, .line-3 { opacity: 1; transform: none; }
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
              session — auth — 80x24
            </span>
          </div>

          <div className="px-6 py-8 sm:px-9 text-[13px] leading-6 sm:text-sm">
            {/* boot log */}
            <div className="space-y-1 text-[#5C8A73] mb-5">
              <p className="line-1">
                <span className="text-[#33FF99]">&gt;</span> initializing session...
                <span className="text-[#33FF99]"> [ok]</span>
              </p>
              <p className="line-3">
                <span className="text-[#33FF99]">&gt;</span> awaiting credentials
                <span className="cursor-blink text-[#33FF99]">_</span>
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="flex items-center gap-2">
                <label htmlFor="email" className="shrink-0 text-[#33FF99]">
                  login:
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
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
                
                {/* Wrapped Input and Eye Button in a relative container */}
                <div className="relative flex-1">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"} // <-- Dynamic type
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full border-0 border-b border-[#1B6B4A]/50 bg-transparent py-1.5 pr-8 text-[#E8F5EE] placeholder-[#3F5C4C] outline-none transition-colors focus:border-[#33FF99] focus-visible:outline-none"
                    style={{ caretColor: "#33FF99" }}
                  />
                  
                  {/* Eye Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-[#5C8A73] transition-colors hover:text-[#33FF99]"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="text-right text-xs">
                <Link to="/forgot-password" className="text-[#5C8A73] underline underline-offset-4 hover:text-[#33FF99]">
                  forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-6 w-full rounded border border-[#33FF99]/40 bg-[#33FF99]/10 py-2.5 text-[#33FF99] transition-colors hover:bg-[#33FF99]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#33FF99] disabled:opacity-50"
              >
                {loading ? (
                  <span>./authenticating<span className="cursor-blink">_</span></span>
                ) : (
                  <span>./login</span>
                )}
              </button>
            </form>
          </div>

          <div className="border-t border-[#1B6B4A]/40 px-6 py-3.5 text-center text-xs sm:px-9">
            <span className="text-[#5C8A73]">no account? </span>
            <Link
              to="/signup"
              className="text-[#33FF99] underline decoration-[#1B6B4A] underline-offset-4 hover:decoration-[#33FF99]"
            >
               ./signup
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
