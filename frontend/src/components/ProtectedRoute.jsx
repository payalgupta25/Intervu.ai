import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import AppNavbar from "./AppNavbar";
import FloatingChat from "./chat/FloatingChat";

function shouldHideNavbar(pathname) {
  return (
    pathname.startsWith("/pro") ||
    pathname.startsWith("/practice/skills/") ||
    pathname.startsWith("/repo-interview")
  );
}

export default function ProtectedRoute({ children }) {
  const [session, setSession] = useState(undefined);
  const { pathname } = useLocation();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (session === undefined) return null;

  if (!session) return <Navigate to="/" replace />;

  const hideNavbar = shouldHideNavbar(pathname);

  return (
    <>
      {!hideNavbar && <AppNavbar />}
      {children}
      <FloatingChat />
    </>
  );
}