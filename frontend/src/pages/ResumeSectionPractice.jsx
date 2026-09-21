import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { supabase } from "../lib/supabaseClient";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function ResumeSectionPractice() {
  const { sectionName } = useParams();
  const navigate = useNavigate();
  const section = decodeURIComponent(sectionName || "");
  const [bank, setBank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Please sign in to practice your resume.");
        const response = await fetch(`${API}/practice/section`, {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: user.id, section_name: section, question_count: 20 }),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.detail || "Could not generate questions.");
        setBank(body);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [section]);

  const questions = useMemo(() => bank?.questions || [], [bank]);
  const question = questions[current];
  const progress = questions.length ? Math.round(((current + 1) / questions.length) * 100) : 0;

  if (loading) return <div className="min-h-screen bg-black text-emerald-400 grid place-items-center font-mono">Generating {section} interview questions…</div>;
  if (error) return <div className="min-h-screen bg-black text-white grid place-items-center p-6"><div className="max-w-lg rounded-xl border border-red-500/30 p-6"><p className="text-red-400">{error}</p><button className="mt-5 text-emerald-400" onClick={() => navigate("/practice")}>Back to sections</button></div></div>;
  if (!question) return <div className="min-h-screen bg-black text-white grid place-items-center">No questions were generated. <button className="text-emerald-400 ml-2" onClick={() => navigate("/practice")}>Go back</button></div>;

  return (
    <main className="min-h-screen bg-black text-white px-6 py-10 md:px-14">
      <button onClick={() => navigate("/practice")} className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400"><ArrowLeft size={16} /> All resume sections</button>
      <div className="mt-12 max-w-4xl">
        <p className="font-mono text-xs uppercase tracking-[.2em] text-emerald-400">{section} · {current + 1} / {questions.length}</p>
        <div className="mt-3 h-1 rounded bg-white/10"><div className="h-full rounded bg-emerald-400" style={{ width: `${progress}%` }} /></div>
        <h1 className="mt-12 text-3xl font-bold leading-tight md:text-5xl">{question.question}</h1>
        {!revealed ? <button onClick={() => setRevealed(true)} className="mt-10 inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 px-5 py-3 text-emerald-300 hover:bg-emerald-400/10"><Sparkles size={17} /> Reveal ideal answer</button> : <section className="mt-10 rounded-2xl border border-white/10 bg-white/[.03] p-6"><p className="mb-3 text-xs uppercase tracking-widest text-emerald-400">Strong answer should cover</p><p className="whitespace-pre-wrap leading-7 text-slate-200">{question.answer}</p></section>}
        <div className="mt-12 flex justify-between border-t border-white/10 pt-6"><button disabled={!current} onClick={() => { setCurrent(current - 1); setRevealed(false); }} className="inline-flex items-center gap-1 disabled:opacity-30"><ChevronLeft /> Previous</button><button disabled={current === questions.length - 1} onClick={() => { setCurrent(current + 1); setRevealed(false); }} className="inline-flex items-center gap-1 rounded-lg bg-white px-5 py-2 font-semibold text-black disabled:opacity-30">Next <ChevronRight /></button></div>
      </div>
    </main>
  );
}
