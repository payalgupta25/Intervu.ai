import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bot,
  ChevronDown,
  Code2,
  FileText,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  Terminal,
  User,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    description: "Overview & launchpad",
    to: "/dashboard",
    icon: LayoutDashboard,
    isActive: (pathname) => pathname === "/dashboard",
  },
  {
    label: "Practice",
    description: "Resume Q&A sections",
    to: "/practice",
    icon: FileText,
    isActive: (pathname) =>
      pathname === "/practice" ||
      pathname.startsWith("/practice/section") ||
      pathname.startsWith("/questionnaire"),
  },
  {
    label: "Skills",
    description: "Topic banks & maps",
    to: "/practice/skills",
    icon: Code2,
    isActive: (pathname) => pathname.startsWith("/practice/skills"),
  },
  {
    label: "Repos",
    description: "GitHub codebase review",
    to: "/repoanalyzer",
    icon: GitBranch,
    isActive: (pathname) =>
      pathname.startsWith("/repoanalyzer") ||
      pathname.startsWith("/repo/analyze") ||
      pathname.startsWith("/repo-interview"),
  },
  {
    label: "Pro",
    description: "Voice mock interviews",
    to: "/pro",
    icon: Sparkles,
    accent: "amber",
    badge: "PRO",
    isActive: (pathname) => pathname.startsWith("/pro"),
  },
  {
    label: "Agent",
    description: "AI career assistant",
    to: "/chat",
    icon: Bot,
    online: true,
    isActive: (pathname) => pathname.startsWith("/chat"),
  },
];

export default function AppNavbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [userInfo, setUserInfo] = useState({ name: "User", email: "" });
  const [openMenuPath, setOpenMenuPath] = useState(null);
  const [mobileOpenPath, setMobileOpenPath] = useState(null);

  const menuOpen = openMenuPath === pathname;
  const mobileOpen = mobileOpenPath === pathname;

  const dropdownRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active || !user) return;
      const name =
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "User";
      setUserInfo({ name, email: user.email || "" });
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active || !session?.user) return;
      const u = session.user;
      setUserInfo({
        name: u.user_metadata?.full_name || u.email?.split("@")[0] || "User",
        email: u.email || "",
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    function handlePointerDown(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpenMenuPath(null);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpenMenuPath(null);
        setMobileOpenPath(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    setOpenMenuPath(null);
    setMobileOpenPath(null);
    await supabase.auth.signOut();
    navigate("/");
  };

  const initial = userInfo.name?.[0]?.toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-40 h-16 w-full shrink-0 border-b border-emerald-500/15 bg-[#050807]/95 backdrop-blur-xl">
      {/* Subtle top emerald hairline highlight */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent" />

      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        {/* ── Brand ── */}
        <Link
          to="/dashboard"
          className="group flex shrink-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 rounded-xl"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-transparent shadow-[0_0_20px_rgba(16,185,129,0.12)] transition-all duration-200 group-hover:border-emerald-400/45 group-hover:shadow-[0_0_24px_rgba(16,185,129,0.22)]">
            <Terminal size={16} className="text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold tracking-tight text-zinc-100 sm:text-xl">
              Intervu<span className="text-emerald-400">.ai</span>
            </span>
          </div>
        </Link>

        {/* ── Desktop Center Nav Dock ── */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.isActive(pathname);
            const isAmber = item.accent === "amber";

            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? isAmber
                      ? "border-amber-400/30 bg-amber-400/[0.12] text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.12)]"
                      : "border-emerald-400/25 bg-emerald-400/[0.12] text-emerald-300 shadow-[0_0_16px_rgba(52,211,153,0.12)]"
                    : "border-transparent text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-100"
                }`}
              >
                <span className="relative flex items-center justify-center">
                  <Icon
                    size={15}
                    className={`transition-transform duration-200 group-hover:scale-105 ${
                      active
                        ? isAmber
                          ? "text-amber-300"
                          : "text-emerald-400"
                        : "text-zinc-500 group-hover:text-zinc-200"
                    }`}
                  />
                  {item.online && (
                    <span className="absolute -right-1 -top-1 flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                  )}
                </span>

                <span>{item.label}</span>

                {item.badge && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider ${
                      active
                        ? "bg-amber-300/20 text-amber-200"
                        : "bg-amber-400/10 text-amber-300/90"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Right Actions ── */}
        <div className="flex items-center gap-2">
          {/* Quick AI Agent pill on tablet/mobile */}
          <Link
            to="/chat"
            aria-label="Open AI Agent"
            className={`flex lg:hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-all ${
              pathname.startsWith("/chat")
                ? "border-emerald-400/35 bg-emerald-400/15 text-emerald-300"
                : "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-300 hover:border-emerald-400/40 hover:bg-emerald-500/10"
            }`}
          >
            <span className="relative flex items-center">
              <Bot size={15} />
              <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            <span className="hidden sm:inline">Agent</span>
          </Link>

          {/* Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() =>
                setOpenMenuPath((prev) => (prev === pathname ? null : pathname))
              }
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className={`group flex items-center gap-2 rounded-xl border px-2 py-1.5 sm:pr-3 transition-all duration-200 ${
                menuOpen
                  ? "border-emerald-400/35 bg-emerald-500/[0.08] text-white"
                  : "border-white/[0.08] bg-white/[0.025] text-zinc-300 hover:border-emerald-500/30 hover:bg-emerald-500/[0.05]"
              }`}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/30 bg-gradient-to-br from-emerald-400/25 to-emerald-500/10 text-xs font-bold text-emerald-200 transition-transform duration-200 group-hover:scale-105">
                {initial}
              </span>
              <span className="hidden sm:inline max-w-[115px] truncate text-[13px] font-medium text-zinc-200">
                {userInfo.name}
              </span>
              <ChevronDown
                size={14}
                className={`hidden sm:block text-zinc-500 transition-transform duration-200 ${
                  menuOpen ? "rotate-180 text-emerald-400" : ""
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2.5 w-64 origin-top-right overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0a0f0c]/95 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl z-50"
              >
                <div className="mb-1 rounded-xl border border-white/[0.05] bg-white/[0.025] px-3 py-2.5">
                  <p className="truncate text-sm font-semibold text-zinc-100">
                    {userInfo.name}
                  </p>
                  {userInfo.email && (
                    <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
                      {userInfo.email}
                    </p>
                  )}
                </div>

                <Link
                  to="/profile"
                  role="menuitem"
                  onClick={() => setOpenMenuPath(null)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                    <User size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-none">Profile & Resume</p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      GitHub · Roles · PDF
                    </p>
                  </div>
                </Link>


                <div className="my-1.5 border-t border-white/[0.07]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-rose-400 transition hover:bg-rose-500/10"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <LogOut size={15} />
                    Sign out
                  </span>
                  <span className="font-mono text-[11px] text-rose-400/70">
                    exit(0)
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile / Tablet Hamburger */}
          <button
            type="button"
            onClick={() =>
              setMobileOpenPath((prev) => (prev === pathname ? null : pathname))
            }
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-zinc-300 transition hover:border-emerald-400/30 hover:text-white lg:hidden"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* ── Mobile / Tablet Slide-down Drawer ── */}
      {mobileOpen && (
        <>
          <div
            onClick={() => setMobileOpenPath(null)}
            className="fixed inset-x-0 bottom-0 top-16 z-30 bg-black/65 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
          />
          <nav
            aria-label="Mobile navigation"
            className="relative z-40 border-b border-emerald-500/15 bg-[#070b09]/95 px-4 pb-5 pt-3 shadow-2xl backdrop-blur-2xl lg:hidden"
          >
            <div className="mx-auto max-w-7xl">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.isActive(pathname);
                  const isAmber = item.accent === "amber";

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpenPath(null)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-all ${
                        active
                          ? isAmber
                            ? "border-amber-400/35 bg-amber-400/[0.1] text-amber-200"
                            : "border-emerald-400/30 bg-emerald-400/[0.1] text-emerald-200"
                          : "border-white/[0.06] bg-white/[0.02] text-zinc-300 hover:border-white/15 hover:bg-white/[0.04]"
                      }`}
                    >
                      <span
                        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                          active
                            ? isAmber
                              ? "border-amber-400/30 bg-amber-400/15 text-amber-300"
                              : "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                            : "border-white/[0.07] bg-white/[0.03] text-zinc-400"
                        }`}
                      >
                        <Icon size={16} />
                        {item.online && (
                          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{item.label}</span>
                          {item.badge && (
                            <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-300">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-zinc-500">
                          {item.description}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpenPath(null)}
                  className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-emerald-400/30 hover:text-white"
                >
                  <User size={14} className="text-emerald-400" />
                  Profile & Resume
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3.5 py-2 font-mono text-xs text-rose-400 hover:bg-rose-500/15"
                >
                  <LogOut size={14} />
                  exit(0)
                </button>
              </div>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
