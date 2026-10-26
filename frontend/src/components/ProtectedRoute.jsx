import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import FloatingChat from "./chat/FloatingChat";

export default function ProtectedRoute({ children }) {
  const { pathname } = useLocation();
  const practicing = pathname.startsWith("/practice/section/") || /^\/practice\/skills\/[^/]+\/?$/.test(pathname);
  const [session, setSession] = useState(undefined);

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

  return (
    <>
      {children}
      {!practicing && <FloatingChat />}
    </>
  );
}
