import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileCode2,
  CircleCheck,
} from "lucide-react";
import jsPDF from "jspdf";
import { supabase } from "../lib/supabaseClient";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const PAGE_BOTTOM_LIMIT = 270;

function addTextWithPageBreak(pdf, lines, x, y, lineHeight) {
  for (const line of Array.isArray(lines) ? lines : [lines]) {
    if (y > PAGE_BOTTOM_LIMIT) {
      pdf.addPage();
      y = 20;
    }

    pdf.text(line, x, y);
    y += lineHeight;
  }

  return y;
}

export default function SkillPractice() {
  const { skill } = useParams();
  const navigate = useNavigate();

  const [bank, setBank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Loading questions...");
  const [graphProgress, setGraphProgress] = useState({});
  const [error, setError] = useState("");

  const [current, setCurrent] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [progressSaveState, setProgressSaveState] = useState("idle");
  const [skillProgress, setSkillProgress] = useState({
    visitedQuestionIds: [],
    loaded: false,
    accessToken: null,
  });

  // --------------------------------------------------
  // FETCH QUESTIONS
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    async function loadQuestions() {
      setLoading(true);
      setLoadingMessage("Loading questions...");
      setBank(null);
      setCurrent(0);
      setRevealed(false);
      setProgressSaveState("idle");
      setSkillProgress({ visitedQuestionIds: [], loaded: false, accessToken: null });
      setError("");

      try {
        let loadedBank = null;
        // Check the cache first so the loading copy reflects what the server is doing.
        const statusResponse = await fetch(
          `${API}/practice/status/${encodeURIComponent(skill)}`,
          { signal: controller.signal }
        );
        if (statusResponse.ok) {
          const status = await statusResponse.json();
          if (status.cached) {
            loadedBank = status;
          }
        }

        if (!loadedBank) {
          setLoadingMessage("Generating questions...");
          setGraphProgress({});
          const response = await fetch(
            `${API}/practice/generate/${encodeURIComponent(skill)}`,
            { signal: controller.signal }
          );

          if (!response.ok) {
            const body = await response.text().catch(() => "");

            throw new Error(
              `Failed to fetch questions (${response.status}): ${body}`
            );
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let completed = false;

          while (true) {
            const { value, done } = await reader.read();
            buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
            const messages = buffer.split("\n\n");
            buffer = messages.pop() || "";

            for (const message of messages) {
              const line = message.split("\n").find((part) => part.startsWith("data: "));
              if (!line) continue;
              const event = JSON.parse(line.slice(6));
              if (event.type === "node_started" || event.type === "node_completed") {
                const state = event.type === "node_started" ? "running" : "completed";
                setGraphProgress((previous) => ({ ...previous, [event.node]: state }));
              } else if (event.type === "error") {
                throw new Error(event.message || "Question generation failed.");
              } else if (event.type === "complete") {
                setGraphProgress((previous) => ({
                  ...previous,
                  build_graph: "completed",
                  graph_questions: "completed",
                  discover_sources: "completed",
                  extract_sources: "completed",
                  merge_and_save: "completed",
                }));
                loadedBank = event.data;
                completed = true;
              }
            }

            if (done) break;
          }
          if (!completed) throw new Error("Question generation ended before returning questions.");
        }

        if (!loadedBank) throw new Error("No question bank was returned for this skill.");
        if (controller.signal.aborted) return;

        setBank(loadedBank);
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          setSkillProgress({ visitedQuestionIds: [], loaded: true, accessToken: null });
          return;
        }

        const bankQuestions = loadedBank.question_bank?.questions ?? loadedBank.questions ?? [];
        let saved = null;
        try {
          const progressResponse = await fetch(
            `${API}/practice/progress?skills=${encodeURIComponent(skill.trim().toLowerCase())}`,
            { signal: controller.signal, headers: { Authorization: `Bearer ${session.access_token}` } }
          );
          if (progressResponse.ok) {
            const progressResult = await progressResponse.json();
            saved = progressResult.progress?.[skill.trim().toLowerCase()];
          }
        } catch (progressError) {
          if (progressError.name === "AbortError") throw progressError;
          console.warn("Could not restore skill progress:", progressError);
        }
        const validIds = new Set(bankQuestions.map((question) => question.question_id).filter(Boolean));
        const visitedQuestionIds = (saved?.visited_question_ids || []).filter((id) => validIds.has(id));
        let resumeIndex = 0;
        if (saved && bankQuestions.length) {
          const lastIndex = saved.last_question_id
            ? bankQuestions.findIndex((question) => question.question_id === saved.last_question_id)
            : -1;
          const baseIndex = lastIndex >= 0
            ? lastIndex
            : Math.min(saved.last_index || 0, bankQuestions.length - 1);
          const visited = new Set(visitedQuestionIds);
          resumeIndex = Array.from({ length: bankQuestions.length }, (_, offset) =>
            (baseIndex + offset + 1) % bankQuestions.length
          ).find((index) => !visited.has(bankQuestions[index].question_id)) ?? 0;
        }
        if (controller.signal.aborted) return;
        setCurrent(resumeIndex);
        setSkillProgress({ visitedQuestionIds, loaded: true, accessToken: session.access_token });
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(err);
          setError(err.message || "Something went wrong.");
        }
      } finally {
        // React StrictMode and route changes abort the previous request. Its
        // finally block must not hide the loader for the active request.
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadQuestions();

    return () => controller.abort();
  }, [skill]);

  // --------------------------------------------------
  // QUESTIONS
  // --------------------------------------------------

  const questions = useMemo(
    () => bank?.question_bank?.questions ?? bank?.questions ?? [],
    [bank]
  );

  const totalQuestions =
    bank?.question_bank?.total_questions ?? questions.length;

  const item = questions[current];
  const visitedIds = skillProgress.visitedQuestionIds;
  const visitedSet = useMemo(() => new Set(visitedIds), [visitedIds]);
  const visitedCount = visitedSet.size;
  const currentQuestionId = item?.question_id;

  const progressPct = questions.length
    ? Math.round((visitedCount / questions.length) * 100)
    : 0;

  useEffect(() => {
    if (!skillProgress.loaded || !currentQuestionId || visitedSet.has(currentQuestionId)) return;
    setSkillProgress((previous) => ({
      ...previous,
      visitedQuestionIds: [...previous.visitedQuestionIds, currentQuestionId],
    }));
  }, [skillProgress.loaded, currentQuestionId, visitedSet]);

  useEffect(() => {
    if (!skillProgress.loaded || !skillProgress.accessToken || !questions.length) return undefined;
    const payload = {
      visited_question_ids: skillProgress.visitedQuestionIds,
      last_question_id: currentQuestionId || null,
      last_index: current,
      total_questions: questions.length,
    };
    const save = async (keepalive = false, reportStatus = false) => {
      if (reportStatus) setProgressSaveState("saving");
      try {
        const response = await fetch(`${API}/practice/progress/${encodeURIComponent(skill)}`, {
        method: "PUT",
        keepalive,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${skillProgress.accessToken}`,
        },
        body: JSON.stringify(payload),
        });
        if (!response.ok) {
          const detail = await response.text().catch(() => "");
          throw new Error(`Progress save failed (${response.status})${detail ? `: ${detail}` : ""}`);
        }
        if (reportStatus) setProgressSaveState("saved");
      } catch (saveError) {
        console.error("Could not save skill progress:", saveError);
        if (reportStatus) setProgressSaveState("error");
      }
    };
    let timerFired = false;
    const timer = window.setTimeout(() => {
      timerFired = true;
      void save(false, true);
    }, 450);
    const saveOnExit = () => { void save(true); };
    window.addEventListener("pagehide", saveOnExit);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", saveOnExit);
      // A route change unmounts this page without firing pagehide. Flush a
      // pending debounce so leaving quickly cannot discard the last question.
      if (!timerFired) void save();
    };
  }, [skillProgress.loaded, skillProgress.accessToken, skillProgress.visitedQuestionIds, currentQuestionId, current, questions.length, skill]);

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  function goTo(index) {
    if (index < 0 || index >= questions.length) return;

    setCurrent(index);
    setRevealed(false);
    const questionId = questions[index]?.question_id;
    if (questionId && !visitedSet.has(questionId)) {
      setSkillProgress((previous) => ({
        ...previous,
        visitedQuestionIds: [...previous.visitedQuestionIds, questionId],
      }));
    }
  }

  function nextQuestion() {
    goTo(current + 1);
  }

  function previousQuestion() {
    goTo(current - 1);
  }

  // --------------------------------------------------
  // PDF
  // --------------------------------------------------

  function downloadPDF() {
    if (questions.length === 0) return;

    const pdf = new jsPDF();
    let y = 20;

    pdf.setFontSize(20);

    y = addTextWithPageBreak(
      pdf,
      `${skill} Interview Questions`,
      20,
      y,
      15
    );

    questions.forEach((q, index) => {
      const question = q?.question ?? "Untitled question";
      const answer = q?.answer ?? "No answer provided.";

      if (y > PAGE_BOTTOM_LIMIT) {
        pdf.addPage();
        y = 20;
      }

      pdf.setFontSize(14);

      const qLines = pdf.splitTextToSize(
        `${index + 1}. ${question}`,
        175
      );

      y = addTextWithPageBreak(
        pdf,
        qLines,
        15,
        y,
        7
      );

      y += 3;

      pdf.setFontSize(11);

      const aLines = pdf.splitTextToSize(
        answer,
        175
      );

      y = addTextWithPageBreak(
        pdf,
        aLines,
        20,
        y,
        6
      );

      y += 8;
    });

    pdf.save(`${skill}-interview-questions.pdf`);
  }

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    if (loadingMessage === "Generating questions...") {
      return <QuestionGenerationGraph progress={graphProgress} skill={skill} />;
    }
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#050505] px-4 py-8 text-white">
        <div className="flex flex-col items-center gap-5">
          <div className="relative h-9 w-9">
            <div className="absolute inset-0 rounded-full border border-white/10" />
            <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-emerald-400" />
          </div>

          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
            {loadingMessage}
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // ERROR
  // --------------------------------------------------

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-4 py-8">
        <p className="max-w-md text-center text-sm text-red-400">
          {error}
        </p>

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-500 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>
    );
  }

  // --------------------------------------------------
  // EMPTY
  // --------------------------------------------------

  if (questions.length === 0) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center px-4 py-8 text-slate-500">
        No questions available for this skill yet.
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="h-[100dvh] overflow-hidden bg-[#050505] text-white">

      {/* ============================================== */}
      {/* BACKGROUND GRID                                */}
      {/* ============================================== */}

      <div
        className="pointer-events-none fixed inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      {/* subtle glow */}

      <div
        className="
          pointer-events-none
          fixed
          left-1/2
          top-[-350px]
          h-[650px]
          w-[900px]
          -translate-x-1/2
          rounded-full
          bg-emerald-500/[0.025]
          blur-[150px]
        "
      />

      {/* ============================================== */}
      {/* PAGE CONTAINER                                 */}
      {/* ============================================== */}

      <div className="relative mx-auto flex h-full min-h-0 w-full max-w-[1500px] flex-col px-3 py-3 sm:px-6 sm:py-4 lg:px-8">

        {/* ============================================ */}
        {/* TOP NAV                                      */}
        {/* ============================================ */}

        <div className="flex shrink-0 items-center justify-between pb-4">

          <button
            onClick={() => navigate(-1)}
            className="
              group
              flex
              items-center
              gap-2
              text-sm
              text-slate-500
              transition
              hover:text-white
            "
          >
            <ArrowLeft
              size={16}
              className="transition-transform group-hover:-translate-x-1"
            />

            Back
          </button>

          <button
            onClick={downloadPDF}
            className="
              flex
              items-center
              gap-2
              rounded-lg
              border
              border-white/[0.08]
              bg-white/[0.025]
              px-4
              py-2.5
              text-xs
              font-medium
              text-slate-400
              transition
              hover:border-white/20
              hover:bg-white/[0.05]
              hover:text-white
            "
          >
            <Download size={15} />
            Export PDF
          </button>

        </div>

        {/* ============================================ */}
        {/* INTERVIEW WINDOW                             */}
        {/* ============================================ */}

        <div
          className="
            min-h-0
            flex-1
            flex
            flex-col
            overflow-hidden
            rounded-[22px]
            border
            border-white/[0.09]
            bg-[#080808]
            shadow-[0_30px_100px_rgba(0,0,0,0.55)]
          "
        >

          {/* ========================================== */}
          {/* WINDOW HEADER                              */}
          {/* ========================================== */}

          <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0b0b0b] px-5">

            <div className="flex items-center gap-2.5">

              <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/10" />

              <div
                className="
                  ml-3
                  flex
                  items-center
                  gap-2
                  rounded-md
                  border
                  border-white/[0.07]
                  bg-white/[0.025]
                  px-3
                  py-1.5
                  font-mono
                  text-[10px]
                  text-slate-500
                "
              >
                <FileCode2 size={12} />

                practice/{skill}
              </div>

            </div>

            <span className="hidden text-[10px] uppercase tracking-[0.2em] text-slate-700 sm:block">
              Skill Practice
            </span>

          </div>

          {/* ========================================== */}
          {/* PROGRESS LINE                              */}
          {/* ========================================== */}

          <div className="h-[2px] shrink-0 bg-white/[0.04]">

            <div
              className="h-full bg-emerald-400 transition-all duration-500"
              style={{
                width: `${progressPct}%`,
              }}
            />

          </div>

          {/* ========================================== */}
          {/* MAIN CONTENT GRID                          */}
          {/* ========================================== */}

          <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(280px,320px)]">

            {/* ======================================== */}
            {/* LEFT QUESTION AREA                       */}
            {/* ======================================== */}

            <section className="flex min-h-0 min-w-0 flex-col overflow-hidden">

              {/* QUESTION CONTENT */}

              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-8 md:px-10 md:py-10 lg:px-14 lg:py-12">

                {/* top metadata */}

                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-3">

                    <span
                      className="
                        text-[10px]
                        font-semibold
                        uppercase
                        tracking-[0.2em]
                        text-emerald-400
                      "
                    >
                      Interview Question
                    </span>

                    <span className="h-px w-7 bg-white/10" />

                    <span className="font-mono text-[11px] text-slate-600">
                      {String(current + 1).padStart(2, "0")} /{" "}
                      {String(totalQuestions).padStart(2, "0")}
                    </span>

                  </div>

                  <span className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase tracking-wider ${item?.source === "website" ? "border-sky-400/20 bg-sky-400/[.06] text-sky-300" : "border-emerald-400/20 bg-emerald-400/[.05] text-emerald-300"}`}>
                    {item?.source === "website" ? "Web source" : item?.source === "graph" ? "Knowledge graph" : item?.source || "Generated"}
                  </span>

                </div>

                <div className="mt-6 max-w-xl">
                  <div
                    className="h-1 overflow-hidden rounded-full bg-white/[.08]"
                    role="progressbar"
                    aria-label="Questions visited"
                    aria-valuemin={0}
                    aria-valuemax={questions.length}
                    aria-valuenow={visitedCount}
                  >
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-[width] duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    <span>{visitedCount} visited</span>
                    <span>{Math.max(0, questions.length - visitedCount)} remaining</span>
                  </div>
                </div>

                {/* QUESTION */}

                <div className="pt-12 md:pt-16">

                  <h1
                    className="
                      max-w-5xl
                      text-[30px]
                      font-bold
                      leading-[1.12]
                      tracking-[-0.025em]
                      text-white
                      sm:text-[36px]
                      md:text-[43px]
                      lg:text-[48px]
                    "
                  >
                    {item?.question}
                  </h1>

                </div>

                {/* REVEAL BUTTON */}

                {!revealed && (
                  <button
                    onClick={() => setRevealed(true)}
                    className="
                      group
                      mt-10
                      flex
                      items-center
                      gap-3
                      rounded-xl
                      border
                      border-white/[0.1]
                      bg-white/[0.025]
                      px-5
                      py-3.5
                      text-sm
                      text-slate-400
                      transition-all
                      hover:border-emerald-400/40
                      hover:bg-emerald-400/[0.04]
                      hover:text-white
                    "
                  >

                    <Sparkles
                      size={17}
                      className="text-emerald-400 transition-transform group-hover:rotate-12"
                    />

                    <span>
                      Reveal ideal answer
                    </span>

                    <span className="ml-1 text-slate-700">
                      →
                    </span>

                  </button>
                )}

                {/* ==================================== */}
                {/* ANSWER                                */}
                {/* ==================================== */}

                {revealed && (
                  <div
                    className="
                      mt-10
                      overflow-hidden
                      rounded-2xl
                      border
                      border-white/[0.09]
                      bg-[#0d0d0d]
                    "
                  >

                    {/* answer header */}

                    <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4 md:px-6">

                      <div className="flex items-center gap-3">

                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-400">

                          <CircleCheck
                            size={15}
                            className="text-black"
                          />

                        </div>

                        <div>

                          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white">
                            Ideal Answer
                          </p>

                          <p className="mt-0.5 text-[10px] text-slate-600">
                            AI-generated reference response
                          </p>

                        </div>

                      </div>

                      <button
                        onClick={() => setRevealed(false)}
                        className="
                          text-[10px]
                          uppercase
                          tracking-wider
                          text-slate-600
                          transition
                          hover:text-slate-300
                        "
                      >
                        Hide
                      </button>

                    </div>

                    {/* answer body */}

                    <div className="px-5 py-5 md:px-6 md:py-6">

                      <p className="whitespace-pre-wrap text-[14px] leading-7 text-slate-300 md:text-[15px]">
                        {item?.answer || "No answer provided."}
                      </p>

                    </div>

                  </div>
                )}

              </div>

              {/* ====================================== */}
              {/* BOTTOM NAVIGATION                      */}
              {/* ====================================== */}

              <div
                className="
                  flex
                  shrink-0
                  items-center
                  justify-between
                  border-t
                  border-white/[0.07]
                  bg-[#080808]
                  px-7
                  py-4
                  md:px-10
                  lg:px-14
                "
              >

                <button
                  onClick={previousQuestion}
                  disabled={current === 0}
                  className="
                    group
                    flex
                    items-center
                    gap-2
                    text-sm
                    text-slate-500
                    transition
                    hover:text-white
                    disabled:cursor-not-allowed
                    disabled:opacity-20
                  "
                >

                  <ChevronLeft
                    size={17}
                    className="transition-transform group-hover:-translate-x-1"
                  />

                  Previous

                </button>

                <button
                  onClick={nextQuestion}
                  disabled={current === questions.length - 1}
                  className="
                    group
                    flex
                    items-center
                    gap-3
                    rounded-xl
                    bg-white
                    px-6
                    py-3
                    text-sm
                    font-semibold
                    text-black
                    transition
                    hover:bg-emerald-400
                    disabled:cursor-not-allowed
                    disabled:opacity-20
                  "
                >

                  Next Question

                  <ChevronRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                  />

                </button>

              </div>

            </section>

            {/* ======================================== */}
            {/* RIGHT SIDEBAR                            */}
            {/* ======================================== */}

            <aside
              className="
                hidden
                min-h-0
                overflow-y-auto
                border-l
                border-white/[0.07]
                bg-[#0b0b0b]
                lg:block
              "
            >

              <div className="flex h-full flex-col p-7">

                {/* heading */}

                <div>

                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-600">
                    Interviewer Tools
                  </p>

                  <p className="mt-2 max-w-[230px] text-xs leading-5 text-slate-600">
                    Tools to help you evaluate your response.
                  </p>

                </div>

                {/* tool card */}

                <button
                  onClick={() => setRevealed((value) => !value)}
                  className={`
                    mt-8
                    w-full
                    rounded-2xl
                    border
                    p-5
                    text-left
                    transition-all
                    ${
                      revealed
                        ? "border-emerald-400/40 bg-emerald-400/[0.06]"
                        : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                    }
                  `}
                >

                  <div
                    className={`
                      flex
                      h-9
                      w-9
                      items-center
                      justify-center
                      rounded-lg
                      ${
                        revealed
                          ? "bg-emerald-400 text-black"
                          : "bg-white/[0.06] text-slate-400"
                      }
                    `}
                  >
                    {revealed ? (
                      <CircleCheck size={18} />
                    ) : (
                      <Sparkles size={18} />
                    )}
                  </div>

                  <div className="mt-5">

                    <p
                      className={`
                        text-sm
                        font-semibold
                        ${
                          revealed
                            ? "text-emerald-300"
                            : "text-white"
                        }
                      `}
                    >
                      {revealed
                        ? "Ideal Answer Revealed"
                        : "Show Ideal Answer"}
                    </p>

                    <p className="mt-1.5 text-xs leading-5 text-slate-600">
                      {revealed
                        ? "Compare your approach with the reference."
                        : "See the AI's recommended approach."}
                    </p>

                  </div>

                </button>

                {/* bottom progress */}

                <div className="mt-auto border-t border-white/[0.07] pt-6">

                  <div className="flex items-end justify-between">

                    <div>

                      <p className="text-[10px] uppercase tracking-[0.18em] text-slate-600">
                        Questions visited
                      </p>

                      <p className="mt-2 text-2xl font-bold tracking-tight text-white">

                        {String(visitedCount).padStart(2, "0")}

                        <span className="ml-1 text-sm font-normal text-slate-600">
                          / {totalQuestions}
                        </span>

                      </p>

                    </div>

                    <span className="font-mono text-xs text-emerald-400">
                      {progressPct}%
                    </span>

                  </div>

                  <p className="mt-3 text-[10px] text-slate-600">
                    You’re on question {current + 1}. Next time, practice resumes at the next unvisited question.
                  </p>

                  <p aria-live="polite" className={`mt-2 text-[10px] ${progressSaveState === "error" ? "text-red-400" : "text-slate-600"}`}>
                    {progressSaveState === "saving" && "Saving progress…"}
                    {progressSaveState === "saved" && "Progress saved"}
                    {progressSaveState === "error" && "Progress could not be saved. Check your connection and backend."}
                  </p>

                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/[0.06]">

                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                      style={{
                        width: `${progressPct}%`,
                      }}
                    />

                  </div>

                </div>

              </div>

            </aside>

          </div>

        </div>

      </div>
    </div>
  );
}

function QuestionGenerationGraph({ progress, skill }) {
  const nodeStyle = (state) => {
    if (state === "completed") return "border-emerald-400/60 bg-emerald-400/10 text-emerald-200";
    if (state === "running") return "border-red-300 bg-red-300/10 text-red-100 shadow-[0_0_24px_rgba(103,232,249,0.14)] animate-pulse";
    return "border-white/10 bg-white/[0.025] text-slate-500";
  };
  const Node = ({ id, label }) => {
    const state = progress[id] || "pending";
    return (
      <div className={`relative z-10 flex min-h-[74px] min-w-[158px] flex-col justify-center rounded-xl border px-4 py-3 transition-all duration-500 ${nodeStyle(state)}`}>
        <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
          {state === "running" && <i className="h-1.5 w-1.5 rounded-full bg-cyan-200 animate-pulse" />}
          {id.replaceAll("_", " ")}
        </span>
        <span className="mt-1 text-xs font-semibold">{label}</span>
        <span className="mt-1 text-[10px] uppercase tracking-wider opacity-70">
          {state === "completed" ? "Done" : state === "running" ? "Running" : "Waiting"}
        </span>
      </div>
    );
  };
  const Link = ({ active }) => (
    <div className={`relative h-px w-8 shrink-0 ${active ? "bg-emerald-400/80" : "bg-white/10"}`}>
      {active && <span className="absolute -right-0.5 -top-[3px] h-[7px] w-[7px] rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]" />}
    </div>
  );
  const Fork = () => (
    <svg className="h-[168px] w-8 shrink-0 overflow-visible" viewBox="0 0 32 168" fill="none" aria-hidden="true">
      <path d="M0 84H12M12 37V131M12 37H32M12 131H32" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
      <path d="M0 84H12M12 37V131M12 37H32M12 131H32" stroke="rgba(52,211,153,0.85)" strokeWidth="1.5" pathLength="1" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-700" style={{ strokeDashoffset: progress.build_graph || progress.discover_sources ? 0 : 1 }} />
    </svg>
  );
  const Join = () => (
    <svg className="h-[168px] w-8 shrink-0 overflow-visible" viewBox="0 0 32 168" fill="none" aria-hidden="true">
      <path d="M0 37H16V84H32M0 131H16V84" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
      <path d="M0 37H16V84H32M0 131H16V84" stroke="rgba(52,211,153,0.85)" strokeWidth="1.5" pathLength="1" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-700" style={{ strokeDashoffset: progress.merge_and_save ? 0 : 1 }} />
    </svg>
  );

  return (
    <div className="flex min-h-[100dvh] items-center justify-center overflow-x-auto bg-[#050505] px-3 py-8 text-white sm:px-5">
      <div className="w-full max-w-6xl">
        <div className="mb-6 text-center sm:mb-10">
          <div className="mx-auto mb-4 h-9 w-9 rounded-full border border-emerald-400/30 bg-emerald-400/10 flex items-center justify-center">
            <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-emerald-300">LangGraph · live execution</p>
          <h1 className="mt-3 text-2xl font-semibold">Generating questions for {skill}</h1>
          {/* <p className="mt-2 text-sm text-slate-500">Parallel research branches join before the question bank is saved.</p> */}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-white/[0.015] p-3 sm:p-5 md:p-8">
          <div className="mx-auto flex w-max items-center gap-3">
            <div className="flex min-w-[88px] flex-col items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-5 py-5 text-center">
              <span className="font-mono text-[10px] tracking-[0.15em] text-slate-400">START</span>
              <span className="mt-1 text-[10px] text-slate-600">{skill}</span>
            </div>
            <Fork />
            <div className="flex flex-col gap-5">
              <div className="flex items-center">
                <Node id="build_graph" label="Build concept graph" />
                <Link active={Boolean(progress.graph_questions)} />
                <Node id="graph_questions" label="Generate questions" />
              </div>
              <div className="flex items-center">
                <Node id="discover_sources" label="Find interview sources" />
                <Link active={Boolean(progress.extract_sources)} />
                <Node id="extract_sources" label="Extract source questions" />
              </div>
            </div>
            <Join />
            <Node id="merge_and_save" label="Merge and save" />
            <Link active={Boolean(progress.merge_and_save)} />
            <div className="flex min-w-[76px] flex-col items-center justify-center rounded-full border border-white/10 bg-white/[0.025] px-4 py-5 text-center">
              <span className="font-mono text-[10px] tracking-[0.15em] text-slate-500">END</span>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-center gap-5 text-[10px] uppercase tracking-[0.14em] text-slate-600">
          <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-cyan-300" />Running</span>
          <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-emerald-400" />Completed</span>
          <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-slate-700" />Waiting</span>
        </div>
      </div>
    </div>
  );
}
