import React, { useState } from "react";

// [x, y, width, title, subtitle]
const NODES = {
  start: [10, 210, 70, "Start"],
  router: [110, 210, 170, "Initial route", "start or answer?"],
  context: [320, 80, 150, "Build context", "build_context"],
  session: [500, 80, 150, "Create session", "create_session"],
  generate: [680, 80, 150, "Plan questions", "generate_questions"],
  serve: [860, 80, 150, "Ask question", "serve_question"],
  evaluate: [320, 340, 150, "Score answer", "evaluate_answer"],
  decide: [560, 340, 180, "Follow up?", "route_after_evaluation"],
  follow: [860, 340, 150, "Probe deeper", "generate_follow_up"],
  end: [1040, 210, 60, "End"],
};

// [from, to, SVG path, label, labelX, labelY]
const EDGES = [
  ["start", "router", "M80 210H110"],
  ["router", "context", "M195 180C195 80 250 80 320 80", "start", 195, 105],
  ["context", "session", "M470 80H500"],
  ["session", "generate", "M650 80H680"],
  ["generate", "serve", "M830 80H860"],
  ["serve", "end", "M1010 80C1070 80 1070 130 1070 186"],
  ["router", "evaluate", "M195 240C195 340 250 340 320 340", "answer", 195, 325],
  ["evaluate", "decide", "M470 340H560"],
  ["decide", "follow", "M740 340H860", "yes", 800, 328],
  ["decide", "serve", "M650 310C650 190 935 220 935 110", "no, next question", 735, 215],
  ["follow", "end", "M1010 340C1070 340 1070 290 1070 234"],
];

const ROUTES = {
  all: {
    label: "Whole graph",
    nodes: Object.keys(NODES),
    note: "One graph handles both jobs: opening a session and processing each answer.",
  },
  open: {
    label: "Starting a session",
    nodes: ["start", "router", "context", "session", "generate", "serve", "end"],
    note: "Your profile becomes a question plan, then the first question is asked.",
  },
  probe: {
    label: "Answer, then follow-up",
    nodes: ["start", "router", "evaluate", "decide", "follow", "end"],
    note: "Your answer to a main question leaves room to dig in, so you get one focused probe.",
  },
  next: {
    label: "Answer, then next question",
    nodes: ["start", "router", "evaluate", "decide", "serve", "end"],
    note: "No probe is needed, or you just answered one, so the interview moves on.",
  },
};

const STAGES = [
  ["build_context", "Build context", "Reads your target role, parsed resume and saved repository analysis, then condenses them into a candidate brief."],
  ["create_session", "Create session", "Opens a session and thread so every answer is tied to the same interview."],
  ["generate_questions", "Plan questions", "A language model writes a question plan from your brief before the first one is asked."],
  ["serve_question", "Ask question", "Serves the next main question. You hear it spoken, with the text hidden until you reveal it."],
  ["evaluate_answer", "Score answer", "Returns technical accuracy, clarity, short feedback and a follow-up decision in a fixed structure."],
  ["route_after_evaluation", "Follow up?", "Allows a probe only when the evaluator asks for one and the current question isn’t already a follow-up."],
  ["generate_follow_up", "Probe deeper", "Writes one follow-up based on what you said, so vague claims get tested."],
];

const JOURNEY = [
  ["Listen", "The question plays aloud. Replay it, stop it, or reveal the text if you need to read it."],
  ["Speak", "Tap the microphone and explain your approach. Live captions appear if your browser supports them."],
  ["Check", "Read the transcript, fix misheard terms, or record again before you submit."],
  ["Submit", "Your answer is scored and the graph picks a follow-up or the next question."],
  ["Review", "At the end, read your overall score and the feedback on every answer."],
];

const UNDER = [
  ["Voice out", "Edge TTS speaks each question. If it fails or autoplay is blocked, your browser’s speech engine takes over."],
  ["Voice in", "Groq Whisper transcribes your recording. If that fails, live captions are used when available."],
  ["Graph state", "LangGraph carries the session, question, answer, context, scores and routing flag. An in-memory checkpointer holds it between requests."],
  ["Keyboard fallback", "No microphone? Type your answer instead. Ctrl or ⌘ + Enter submits from the text box."],
  ["Ending early", "You can end at any point and go straight to the review of what you’ve answered."],
  ["Better answers", "State your assumption, give the approach, name one trade-off, then say what you’d check in production."],
];

function Graph() {
  const [route, setRoute] = useState("all");
  const lit = ROUTES[route].nodes;

  return (
    <div className="overflow-hidden rounded-3xl border border-white/[.08] bg-[#090b0d] shadow-[0_24px_80px_rgba(0,0,0,.22)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5" aria-hidden="true"><span className="h-2 w-2 rounded-full bg-rose-300/70" /><span className="h-2 w-2 rounded-full bg-amber-200/70" /><span className="h-2 w-2 rounded-full bg-emerald-200/70" /></div>
          <span className="font-mono text-[10px] text-zinc-400">services / interview / graph.py</span>
        </div>
        <span className="rounded-full border border-emerald-200/15 bg-emerald-200/[.04] px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-emerald-100/70">StateGraph · interactive map</span>
      </div>

      <div className="flex flex-col gap-4 border-b border-white/[.06] p-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Highlight a route">
          {Object.entries(ROUTES).map(([key, item], index) => (
            <button
              key={key}
              type="button"
              aria-pressed={route === key}
              onClick={() => setRoute(key)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${route === key ? "border-white/20 bg-white text-black" : "border-transparent bg-white/[.025] text-zinc-400 hover:border-white/[.08] hover:text-white"}`}
            >
              <span className={`font-mono text-[9px] ${route === key ? "text-zinc-500" : "text-zinc-600"}`}>0{index + 1}</span>{item.label}
            </button>
          ))}
        </div>
        <p className="max-w-md text-xs leading-5 text-zinc-400" aria-live="polite">{ROUTES[route].note}</p>
      </div>

      <div className="overflow-x-auto px-3 py-5 sm:px-6 sm:py-7">
        <svg
          viewBox="0 0 1110 400"
          className="flow-graph w-full min-w-[960px]"
          role="img"
          aria-label="Interview graph: a new session builds context, creates a session, plans and asks a question. An answer is scored, then gets a follow-up or the next question."
        >
          <defs>
            <pattern id="interview-graph-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#fff" strokeOpacity=".025" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="1110" height="400" fill="url(#interview-graph-grid)" />
          {EDGES.map(([from, to, path, label, labelX, labelY], index) => {
            const active = lit.includes(from) && lit.includes(to);
            return (
              <g key={path} opacity={active ? 1 : 0.18}>
                <path d={path} fill="none" stroke="#3a4254" strokeWidth="1.5" strokeDasharray="4 6" />
                {active && [0, 1].map((particle) => (
                  <circle key={particle} r="3.5" fill="#fff" className="flow-dot">
                    <animateMotion path={path} dur="2.4s" begin={`-${particle * 1.2 + index * 0.15}s`} repeatCount="indefinite" />
                  </circle>
                ))}
                {label && <text x={labelX} y={labelY} textAnchor="middle" fontSize="12" fill="#8b93a7">{label}</text>}
              </g>
            );
          })}
          {Object.entries(NODES).map(([id, [x, y, width, title, subtitle]]) => {
            const emphasized = id === "router" || id === "decide";
            const focused = (route === "probe" && id === "follow") || (route === "next" && id === "serve");
            const height = subtitle ? 60 : 44;
            return (
              <g key={id} opacity={lit.includes(id) ? 1 : 0.25}>
                {focused && <rect x={x - 4} y={y - height / 2 - 4} width={width + 8} height={height + 8} rx="17" fill="none" stroke="#6ee7b7" strokeOpacity=".16" strokeWidth="5" />}
                <rect x={x} y={y - height / 2} width={width} height={height} rx="13" fill={emphasized ? "#f4f4f5" : focused ? "#10201a" : "#0b0d10"} stroke={emphasized ? "#f4f4f5" : focused ? "#6ee7b7" : "#252b38"} />
                <text x={x + width / 2} y={subtitle ? y - 4 : y + 5} textAnchor="middle" fontSize="14" fontWeight="600" fill={emphasized ? "#0a0b0c" : focused ? "#d1fae5" : "#f4f4f5"}>{title}</text>
                {subtitle && <text x={x + width / 2} y={y + 15} textAnchor="middle" fontSize="10.5" fontFamily="monospace" fill={emphasized ? "#555b68" : "#7b8294"}>{subtitle}</text>}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function Heading({ title, text }) {
  return (
    <div className="mb-6 max-w-2xl">
      <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-zinc-400">{text}</p>
    </div>
  );
}

function StageList() {
  return (
    <ol className="overflow-hidden rounded-2xl border border-white/[.08] bg-white/[.07] lg:grid lg:grid-cols-2 lg:gap-px">
      {STAGES.map(([node, title, body], index) => (
        <li key={node} className="grid grid-cols-[40px_1fr] gap-3 bg-[#090b0d] p-4 sm:grid-cols-[48px_1fr] sm:gap-4 sm:p-5">
          <span className="pt-0.5 font-mono text-[10px] tracking-wider text-emerald-200/70">0{index + 1}</span>
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
              <code className="font-mono text-[9px] text-zinc-600">{node}</code>
            </div>
            <p className="mt-1.5 text-xs leading-5 text-zinc-400">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function JourneySteps() {
  return (
    <ol className="grid overflow-hidden rounded-2xl border border-white/[.08] bg-[#090b0d] sm:grid-cols-2 lg:grid-cols-5">
      {JOURNEY.map(([title, body], index) => (
        <li key={title} className="relative border-b border-white/[.07] p-4 last:border-0 sm:border-r sm:p-5 lg:border-b-0 lg:last:border-r-0">
          <span className="font-mono text-[10px] tracking-[.14em] text-zinc-600">0{index + 1} / 05</span>
          <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
          <p className="mt-2 text-xs leading-5 text-zinc-400">{body}</p>
        </li>
      ))}
    </ol>
  );
}

function NotesGrid() {
  return (
    <div className="grid gap-x-8 md:grid-cols-2">
      {UNDER.map(([title, body], index) => (
        <article key={title} className="grid grid-cols-[32px_1fr] gap-3 border-t border-white/[.08] py-4 sm:py-5">
          <span className="font-mono text-[9px] text-zinc-600">0{index + 1}</span>
          <div>
            <h3 className="text-sm font-medium text-zinc-200">{title}</h3>
            <p className="mt-1.5 text-xs leading-5 text-zinc-500">{body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function InterviewFlowPanel({ onStart }) {
  return (
    <div className="space-y-14 py-12 text-left sm:space-y-20 sm:py-16">
      <style>{`@media (prefers-reduced-motion: reduce) { .flow-dot { display: none; } }`}</style>

      <section>
        <Heading title="How your interview thinks" text="Every request enters a LangGraph workflow. Pick a route to see which steps run." />
        <Graph />
      </section>

      <section className="grid gap-6 lg:grid-cols-[.72fr_1.28fr] lg:gap-12">
        <Heading title="What each step does" text="The opening path builds a question plan. Every answer then returns to the graph for evaluation and routing." />
        <StageList />
      </section>

      <section>
        <Heading title="Your side of the table" text="What you do on each question, from hearing it to reviewing it." />
        <JourneySteps />
      </section>

      <section className="grid gap-6 lg:grid-cols-[.72fr_1.28fr] lg:gap-12">
        <Heading title="Good to know" text="How voice and state work, and what to do when something goes wrong." />
        <NotesGrid />
      </section>

      <section className="relative flex flex-col items-start justify-between gap-5 overflow-hidden rounded-3xl border border-emerald-100/15 bg-[#111913] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-300/[.08] blur-3xl" />
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[.16em] text-emerald-200/60">Your next session</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Ready to answer out loud?</h2>
          <p className="mt-1 text-sm text-zinc-400">Find a quiet spot and allow microphone access when asked.</p>
        </div>
        <button type="button" onClick={onStart} className="relative inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-200 px-6 py-3 text-sm font-semibold text-[#07100b] transition hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-100">
          Start interview <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
  );
}
