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
  const [error, setError] = useState("");

  const [current, setCurrent] = useState(0);
  const [revealed, setRevealed] = useState(false);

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
      setError("");

      try {
        // Check the cache first so the loading copy reflects what the server is doing.
        const statusResponse = await fetch(
          `${API}/practice/status/${encodeURIComponent(skill)}`,
          { signal: controller.signal }
        );
        if (statusResponse.ok) {
          const status = await statusResponse.json();
          if (status.cached) {
            setBank(status);
            return;
          }
        }

        setLoadingMessage("Generating questions...");
        const response = await fetch(
          `${API}/practice/${encodeURIComponent(skill)}`,
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          const body = await response.text().catch(() => "");

          throw new Error(
            `Failed to fetch questions (${response.status}): ${body}`
          );
        }

        const data = await response.json();
        setBank(data);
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

  const progressPct = questions.length
    ? Math.round(((current + 1) / questions.length) * 100)
    : 0;

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  function goTo(index) {
    if (index < 0 || index >= questions.length) return;

    setCurrent(index);
    setRevealed(false);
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
    return (
      <div className="h-screen overflow-hidden bg-[#050505] flex items-center justify-center text-white">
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
      <div className="h-screen overflow-hidden bg-[#050505] flex flex-col items-center justify-center gap-5">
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
      <div className="h-screen overflow-hidden bg-[#050505] flex items-center justify-center text-slate-500">
        No questions available for this skill yet.
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="h-screen overflow-hidden bg-[#050505] text-white">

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

      <div className="relative mx-auto flex h-full w-full max-w-[1500px] flex-col px-4 py-4 sm:px-6 lg:px-8">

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

          <div className="grid h-[calc(100%-50px)] min-h-0 lg:grid-cols-[minmax(0,1fr)_320px]">

            {/* ======================================== */}
            {/* LEFT QUESTION AREA                       */}
            {/* ======================================== */}

            <section className="flex min-h-0 min-w-0 flex-col overflow-hidden">

              {/* QUESTION CONTENT */}

              <div className="min-h-0 flex-1 overflow-y-auto px-7 py-8 md:px-10 md:py-10 lg:px-14 lg:py-12">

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

                  <span className="font-mono text-[10px] text-slate-700">
                    {item?.source || "generated"}
                  </span>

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
                        Progress
                      </p>

                      <p className="mt-2 text-2xl font-bold tracking-tight text-white">

                        {String(current + 1).padStart(2, "0")}

                        <span className="ml-1 text-sm font-normal text-slate-600">
                          / {totalQuestions}
                        </span>

                      </p>

                    </div>

                    <span className="font-mono text-xs text-emerald-400">
                      {progressPct}%
                    </span>

                  </div>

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
