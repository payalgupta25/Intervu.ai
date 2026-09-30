import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { toast } from "react-hot-toast";
import {
  ArrowLeft,
  Sparkles,
  Send,
  Terminal,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  RotateCcw,
  Zap,
  BarChart2,
  ChevronRight,
  ShieldCheck,
  Brain,
  MessageSquare,
  Award,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function ProInterview() {
  const navigate = useNavigate();

  // User & Profile State
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [userLoading, setUserLoading] = useState(true);

  // Interview Session State
  // screen: 'lobby' | 'initializing' | 'in_progress' | 'completed'
  const [screen, setScreen] = useState("lobby");
  const [sessionId, setSessionId] = useState(null);
  const [threadId, setThreadId] = useState(null);
  const [targetDomain, setTargetDomain] = useState("");

  // Question & Navigation State
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [currentQuestionId, setCurrentQuestionId] = useState("");
  const [isFollowUp, setIsFollowUp] = useState(false);
  const [parentQuestionId, setParentQuestionId] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(0);

  // Candidate Answer & Submission
  const [answerInput, setAnswerInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // History & Evaluations
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const [completedHistory, setCompletedHistory] = useState([]);
  const [initLogs, setInitLogs] = useState([]);

  // Final Session Details for Completed Screen
  const [finalSessionData, setFinalSessionData] = useState(null);

  const textareaRef = useRef(null);

  // 1. Fetch authenticated user & profile
  useEffect(() => {
    let isMounted = true;
    async function loadUserData() {
      try {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
          navigate("/login");
          return;
        }

        if (isMounted) setUser(authUser);

        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .single();

        if (isMounted && profileData) {
          setProfile(profileData);
          if (profileData.target_roles && profileData.target_roles.length > 0) {
            setTargetDomain(profileData.target_roles[0]);
          }
        }
      } catch (err) {
        console.error("Error loading user:", err);
      } finally {
        if (isMounted) setUserLoading(false);
      }
    }

    loadUserData();
    return () => {
      isMounted = false;
    };
  }, [navigate]);

  // Focus textarea when question changes
  useEffect(() => {
    if (screen === "in_progress" && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [screen, currentQuestionId]);

  // 2. Start Interview Session
  const handleStartSession = async () => {
    if (!user) {
      toast.error("Please login to begin");
      return;
    }

    setScreen("initializing");
    setInitLogs([
      "Connecting to Intervu AI Graph Engine...",
      "Extracting resume profile & normalized skills...",
      "Ingesting GitHub repositories & AST architectural context...",
      "Invoking LangGraph: build_context -> create_session -> generate_questions...",
    ]);

    try {
      const response = await fetch(`${API_BASE}/interview/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.detail || data.error || "Failed to start interview session");
      }

      setSessionId(data.session_id);
      setThreadId(data.thread_id);
      setTargetDomain(data.domain || targetDomain || "Software Engineer");
      setCurrentQuestion(data.current_question);
      setCurrentQuestionId(data.question_id);
      setIsFollowUp(data.question_type === "follow_up");
      setQuestionIndex(data.current_question_index || 1);
      setTotalQuestions(data.total_questions || 15);
      setLastEvaluation(null);
      setCompletedHistory([]);
      setAnswerInput("");

      setScreen("in_progress");
      toast.success("Interview session initialized! Question 1 is ready.");
    } catch (err) {
      console.error("Interview start error:", err);
      toast.error(err.message || "Failed to start interview session");
      setScreen("lobby");
    }
  };

  // 3. Submit Candidate Answer
  const handleSubmitAnswer = async (e) => {
    if (e) e.preventDefault();

    const trimmedAnswer = answerInput.trim();
    if (!trimmedAnswer) {
      toast.error("Please provide an answer before submitting.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/interview/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          question_id: currentQuestionId,
          answer: trimmedAnswer,
          thread_id: threadId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.detail || data.error || "Failed to process interview answer");
      }

      // Record this exchange in completed history for review
      const record = {
        questionId: currentQuestionId,
        question: currentQuestion,
        answer: trimmedAnswer,
        isFollowUp: isFollowUp,
        parentQuestionId: parentQuestionId,
        technicalAccuracy: data.technical_accuracy,
        clarityScore: data.clarity_score,
        feedback: data.feedback,
        shouldFollowUp: data.should_follow_up,
      };

      setCompletedHistory((prev) => [...prev, record]);

      // Set last evaluation banner to show feedback to the candidate
      setLastEvaluation({
        question: currentQuestion,
        answer: trimmedAnswer,
        technicalAccuracy: data.technical_accuracy,
        clarityScore: data.clarity_score,
        feedback: data.feedback,
        shouldFollowUp: data.should_follow_up,
        isFollowUpQuestionNow: data.is_follow_up,
      });

      // Check if session reached completion
      if (data.status === "completed" || !data.current_question) {
        toast.success("Interview complete! Calculating comprehensive performance summary...");
        await fetchFinalSession(sessionId);
        setScreen("completed");
        return;
      }

      // Advance to next question (either follow-up or next main question)
      setCurrentQuestion(data.current_question);
      setCurrentQuestionId(data.question_id);
      setIsFollowUp(Boolean(data.is_follow_up));
      setParentQuestionId(data.parent_question_id || null);

      if (data.current_question_index) {
        setQuestionIndex(data.current_question_index);
      }
      if (data.total_questions) {
        setTotalQuestions(data.total_questions);
      }

      // Clear input
      setAnswerInput("");

      if (data.is_follow_up) {
        toast("Adaptive follow-up triggered!", {
          icon: "⚡",
          style: {
            background: "#18181b",
            color: "#fbbf24",
            border: "1px solid #f59e0b",
          },
        });
      } else {
        toast.success("Answer evaluated. Moving to next question.");
      }
    } catch (err) {
      console.error("Submit answer error:", err);
      toast.error(err.message || "Failed to submit answer. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. Fetch final session data for completed screen
  const fetchFinalSession = async (sessId) => {
    try {
      const res = await fetch(`${API_BASE}/interview/session/${sessId}`);
      const data = await res.json();
      if (data.success && data.session) {
        setFinalSessionData(data.session);
      }
    } catch (err) {
      console.error("Error fetching completed session:", err);
    }
  };

  // 5. Early exit / end interview
  const handleEndInterviewEarly = async () => {
    if (!sessionId) {
      setScreen("lobby");
      return;
    }
    const confirm = window.confirm("Are you sure you want to end this interview session early?");
    if (!confirm) return;

    try {
      await fetch(`${API_BASE}/interview/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      });
      await fetchFinalSession(sessionId);
      setScreen("completed");
      toast.success("Interview ended. Here is your evaluation review.");
    } catch (err) {
      setScreen("lobby");
    }
  };

  // Handle Ctrl+Enter shortcut in textarea
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmitAnswer();
    }
  };

  // -------------------------------------------------------------
  // RENDER: Loading User State
  // -------------------------------------------------------------
  if (userLoading) {
    return (
      <div className="min-h-screen bg-[#050807] flex items-center justify-center font-mono">
        <div className="text-emerald-400 flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm tracking-wider animate-pulse">Initializing Pro Engine...</span>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // RENDER: Screen 1 - Lobby
  // -------------------------------------------------------------
  if (screen === "lobby") {
    return (
      <div className="min-h-screen bg-[#050807] text-zinc-100 flex flex-col relative overflow-hidden font-sans">
        {/* Background Gradients */}
        <div className="pointer-events-none fixed inset-0 opacity-[0.08]" style={{
          backgroundImage: "linear-gradient(to right, #00ff99 1px, transparent 1px), linear-gradient(to bottom, #00ff99 1px, transparent 1px)",
          backgroundSize: "44px 44px"
        }} />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-emerald-500/10 blur-[150px] rounded-full pointer-events-none" />

        {/* Top Navbar */}
        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-emerald-500/15 bg-black/40 backdrop-blur-md">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-mono group"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            Back to Dashboard
          </button>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-xs text-emerald-400 font-semibold tracking-wider uppercase">
              Pro Technical Arena
            </span>
          </div>
        </nav>

        {/* Lobby Content */}
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-4xl mx-auto text-center">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-xs font-mono text-emerald-300 mb-6 shadow-[0_0_20px_rgba(0,255,153,0.15)]">
            <Sparkles size={14} className="text-emerald-400" />
            <span>Autonomous Multi-Turn AI Mock Interview</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-4">
            Simulate A Real <span className="text-emerald-400">Technical Interview</span>
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg max-w-2xl leading-relaxed mb-10">
            Powered by an intelligent state graph. Questions are custom-synthesized from your resume and GitHub repositories, with real-time answer scoring and adaptive follow-up challenges.
          </p>

          {/* Candidate Context Briefing Card */}
          <div className="w-full bg-[#0a0f0c] border border-emerald-500/20 rounded-2xl p-6 sm:p-8 mb-10 text-left shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-emerald-500/15">
              <div>
                <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest block mb-1">
                  Candidate Session Profile
                </span>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  {profile?.full_name || user?.email?.split("@")[0] || "Candidate"}
                </h3>
              </div>
              <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 rounded-xl">
                <Brain size={18} className="text-emerald-400" />
                <span className="font-mono text-sm text-emerald-300 font-semibold">
                  Role: {targetDomain || "Backend Engineer"}
                </span>
              </div>
            </div>

            {/* Checklist of what the Graph executes */}
            <div className="grid sm:grid-cols-3 gap-4 pt-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200">Context Synthesis</h4>
                  <p className="text-xs text-zinc-500 mt-1">Deep analysis of resume projects, tech stack & repo architectures.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200">Adaptive Follow-ups</h4>
                  <p className="text-xs text-zinc-500 mt-1">LLM dynamically probes vague explanations or architectural trade-offs.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200">Database Persistence</h4>
                  <p className="text-xs text-zinc-500 mt-1">Every answer, metric score, and follow-up is archived to Supabase.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Start Session CTA */}
          <button
            onClick={handleStartSession}
            className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-emerald-400 text-black font-extrabold text-base sm:text-lg hover:bg-emerald-300 transition-all duration-200 shadow-[0_0_35px_rgba(0,255,153,0.3)] hover:scale-[1.02] active:scale-[0.98]"
          >
            <Zap size={20} className="fill-black text-black group-hover:rotate-12 transition-transform" />
            <span>Start Interview Session</span>
            <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </main>
      </div>
    );
  }

  // -------------------------------------------------------------
  // RENDER: Screen 2 - Initializing State
  // -------------------------------------------------------------
  if (screen === "initializing") {
    return (
      <div className="min-h-screen bg-[#050807] text-white flex flex-col items-center justify-center px-6 font-mono">
        <div className="max-w-lg w-full bg-[#0a0f0c] border border-emerald-500/25 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          {/* Header dots */}
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-white/10">
            <span className="w-3 h-3 rounded-full bg-red-500/80" />
            <span className="w-3 h-3 rounded-full bg-amber-400/80" />
            <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
            <span className="text-xs text-zinc-500 ml-2">intervu_graph_runtime</span>
          </div>

          <div className="flex flex-col items-center text-center my-6">
            <div className="w-14 h-14 border-4 border-emerald-400/20 border-t-emerald-400 rounded-full animate-spin mb-4" />
            <h3 className="text-lg font-bold text-zinc-200">Synthesizing Technical Interview</h3>
            <p className="text-xs text-zinc-400 mt-1">Analyzing codebase & generating structured questions...</p>
          </div>

          <div className="space-y-2 text-xs text-emerald-400/80 bg-black/60 p-4 rounded-xl border border-emerald-500/10">
            {initLogs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-zinc-600 select-none">&gt;</span>
                <span className="animate-pulse">{log}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // RENDER: Screen 3 - In Progress Question & Answer
  // -------------------------------------------------------------
  if (screen === "in_progress") {
    return (
      <div className="min-h-screen bg-[#050807] text-zinc-100 flex flex-col font-sans">
        {/* Top Header Bar */}
        <header className="relative z-10 shrink-0 border-b border-emerald-500/15 bg-black/40 backdrop-blur-md px-6 sm:px-10 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={handleEndInterviewEarly}
              className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs font-mono group"
              title="Finish or exit interview"
            >
              <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
              <span className="hidden sm:inline">End Session</span>
            </button>
            <div className="h-4 w-px bg-zinc-800" />
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-zinc-400">Domain:</span>
              <span className="font-mono text-xs text-emerald-300 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
                {targetDomain}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Question Counter Pill */}
            <div className="flex items-center gap-1.5 font-mono text-xs bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg">
              <span className="text-zinc-400">Question</span>
              <span className="text-emerald-400 font-bold">{questionIndex}</span>
              {totalQuestions > 0 && (
                <>
                  <span className="text-zinc-600">/</span>
                  <span className="text-zinc-400">{totalQuestions}</span>
                </>
              )}
            </div>

            {/* Session ID */}
            <span className="hidden md:inline font-mono text-[11px] text-zinc-600">
              sid:{sessionId?.slice(0, 8)}
            </span>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 flex flex-col max-w-5xl w-full mx-auto p-4 sm:p-8 overflow-y-auto">
          {/* Previous Evaluation Feedback (If an answer was evaluated right before) */}
          {lastEvaluation && (
            <div className="mb-6 p-5 rounded-2xl bg-[#0c1410] border border-emerald-500/30 animate-in fade-in slide-in-from-top-3 duration-300 shadow-lg">
              <div className="flex items-center justify-between mb-3 pb-3 border-b border-emerald-500/15">
                <span className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                  <ShieldCheck size={16} /> Evaluation Feedback on Previous Answer
                </span>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span className="text-zinc-400">Accuracy:</span>
                    <span className="font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded">
                      {lastEvaluation.technicalAccuracy ?? "N/A"}/10
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span className="text-zinc-400">Clarity:</span>
                    <span className="font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded">
                      {lastEvaluation.clarityScore ?? "N/A"}/10
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-zinc-300 leading-relaxed">
                {lastEvaluation.feedback}
              </p>

              {lastEvaluation.isFollowUpQuestionNow && (
                <div className="mt-3 inline-flex items-center gap-2 text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/25 px-3 py-1.5 rounded-lg">
                  <AlertCircle size={14} />
                  <span>The AI interviewer is probing deeper with an adaptive follow-up below:</span>
                </div>
              )}
            </div>
          )}

          {/* Current Question Card */}
          <div className="bg-[#0a0f0c] border border-emerald-500/20 rounded-3xl p-6 sm:p-8 mb-6 shadow-xl relative overflow-hidden">
            {/* Top Question Tag */}
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                {isFollowUp ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300 animate-pulse">
                    <Zap size={13} className="fill-amber-300" />
                    Adaptive Follow-Up
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                    <Terminal size={13} />
                    Main Technical Question
                  </span>
                )}
                {parentQuestionId && (
                  <span className="text-xs font-mono text-zinc-500">
                    (Stemmed from {parentQuestionId})
                  </span>
                )}
              </div>

              <span className="text-xs font-mono text-zinc-500">
                ID: {currentQuestionId}
              </span>
            </div>

            {/* Question Text */}
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-zinc-100 leading-snug tracking-tight">
              {currentQuestion}
            </h2>
          </div>

          {/* Candidate Answer Box */}
          <form onSubmit={handleSubmitAnswer} className="flex-1 flex flex-col">
            <div className="relative flex-1 flex flex-col bg-[#070b09] border border-emerald-500/20 rounded-3xl p-4 sm:p-6 shadow-xl focus-within:border-emerald-400/50 transition-colors">
              <div className="flex items-center justify-between mb-3 text-xs font-mono text-zinc-500">
                <span className="flex items-center gap-1.5">
                  <MessageSquare size={14} className="text-emerald-400" />
                  Your Technical Answer:
                </span>
                <span>{answerInput.length} chars</span>
              </div>

              <textarea
                ref={textareaRef}
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSubmitting}
                rows={8}
                placeholder="Type your technical response in detail... Explain architecture decisions, trade-offs, APIs, databases, or error handling. (Press Ctrl + Enter to submit)"
                className="w-full flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-600 outline-none resize-none font-mono text-sm leading-relaxed"
              />

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-emerald-500/10 mt-4">
                <div className="text-xs font-mono text-zinc-500 hidden sm:block">
                  Hint: Be specific about technologies, trade-offs, and implementation details.
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting || !answerInput.trim()}
                    className="flex items-center justify-center gap-2 bg-emerald-400 text-black px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-300 disabled:opacity-40 disabled:hover:bg-emerald-400 transition-all shadow-[0_0_20px_rgba(0,255,153,0.2)] hover:scale-[1.02] active:scale-[0.98] w-full sm:w-auto"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                        <span>Evaluating Answer...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Answer</span>
                        <Send size={16} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </main>
      </div>
    );
  }

  // -------------------------------------------------------------
  // RENDER: Screen 4 - Completed / Review
  // -------------------------------------------------------------
  if (screen === "completed") {
    const questionsAnswered = completedHistory.length;
    const avgScore =
      finalSessionData?.total_score ||
      (questionsAnswered > 0
        ? (
            completedHistory.reduce((sum, item) => sum + (item.technicalAccuracy || 0), 0) /
            questionsAnswered
          ).toFixed(1)
        : "N/A");

    return (
      <div className="min-h-screen bg-[#050807] text-zinc-100 flex flex-col font-sans">
        {/* Top Bar */}
        <header className="px-6 sm:px-10 py-5 border-b border-emerald-500/15 bg-black/40 backdrop-blur-md flex items-center justify-between">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-mono"
          >
            <ArrowLeft size={16} /> Dashboard
          </button>
          <span className="font-mono text-xs text-emerald-400 font-bold uppercase tracking-wider">
            Interview Performance Report
          </span>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-10">
          {/* Score Header Banner */}
          <div className="bg-[#0a0f0c] border border-emerald-500/25 rounded-3xl p-8 mb-10 text-center relative overflow-hidden shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-mono mb-4">
              <Award size={14} /> Session Completed
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold mb-2">
              Mock Interview Results
            </h1>
            <p className="text-zinc-400 text-sm max-w-md mx-auto mb-8">
              Target Role: <strong className="text-emerald-300">{targetDomain}</strong>
            </p>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
              <div className="bg-black/40 border border-emerald-500/15 p-4 rounded-2xl">
                <span className="text-xs font-mono text-zinc-500 uppercase block mb-1">Overall Score</span>
                <span className="text-3xl font-extrabold text-emerald-400">{avgScore}</span>
                <span className="text-xs text-zinc-500 block">/ 10</span>
              </div>
              <div className="bg-black/40 border border-emerald-500/15 p-4 rounded-2xl">
                <span className="text-xs font-mono text-zinc-500 uppercase block mb-1">Answered</span>
                <span className="text-3xl font-extrabold text-zinc-100">{questionsAnswered}</span>
                <span className="text-xs text-zinc-500 block">questions</span>
              </div>
              <div className="col-span-2 sm:col-span-1 bg-black/40 border border-emerald-500/15 p-4 rounded-2xl">
                <span className="text-xs font-mono text-zinc-500 uppercase block mb-1">Follow-ups Handled</span>
                <span className="text-3xl font-extrabold text-amber-300">
                  {completedHistory.filter((q) => q.isFollowUp).length}
                </span>
                <span className="text-xs text-zinc-500 block">adaptive probes</span>
              </div>
            </div>

            <div className="mt-8 flex justify-center gap-4">
              <button
                onClick={handleStartSession}
                className="flex items-center gap-2 bg-emerald-400 text-black px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-300 transition-all shadow-lg"
              >
                <RotateCcw size={16} /> Start Another Session
              </button>
            </div>
          </div>

          {/* Transcript Accordion / List */}
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <BarChart2 size={20} className="text-emerald-400" />
            Interview Transcript & Question Breakdown
          </h2>

          <div className="space-y-6">
            {completedHistory.map((item, idx) => (
              <div
                key={idx}
                className={`p-6 rounded-2xl border ${
                  item.isFollowUp
                    ? "bg-[#0c0f0a] border-amber-500/25"
                    : "bg-[#090d0b] border-emerald-500/15"
                } space-y-4`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-zinc-500">#{idx + 1}</span>
                    {item.isFollowUp ? (
                      <span className="text-xs font-mono font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded">
                        Adaptive Follow-Up
                      </span>
                    ) : (
                      <span className="text-xs font-mono font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded">
                        Main Question
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-zinc-400">
                      Score: <strong className="text-emerald-300">{item.technicalAccuracy}/10</strong>
                    </span>
                  </div>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-zinc-100">
                  {item.question}
                </h3>

                <div className="bg-black/50 p-4 rounded-xl border border-white/5 font-mono text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  <span className="text-zinc-500 block mb-1">// Your Answer:</span>
                  {item.answer}
                </div>

                <div className="bg-emerald-950/20 p-4 rounded-xl border border-emerald-500/20 text-xs text-zinc-300 space-y-1">
                  <span className="text-emerald-400 font-bold block mb-1">
                    AI Evaluation & Critique:
                  </span>
                  <p>{item.feedback}</p>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    );
  }

  return null;
}
