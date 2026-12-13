import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { toast } from "react-hot-toast";
import {
  ArrowLeft,
  Sparkles,
  Send,
  Bot,
  Terminal,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
  Zap,
  BarChart2,
  ChevronRight,
  ShieldCheck,
  Brain,
  MessageSquare,
  Award,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Square,
  Eye,
  EyeOff,
  Loader2,
  Edit3,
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

  // Voice Form: Question Voice State & Text concealment
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [showQuestionText, setShowQuestionText] = useState(false);
  const audioPlayerRef = useRef(null);

  // Voice Form: Candidate Microphone Recording & STT
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [allowKeyboardFallback, setAllowKeyboardFallback] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);
  const timerRef = useRef(null);
  const recognitionRef = useRef(null);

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

  // Clean up all audio/stream on unmount
  useEffect(() => {
    return () => {
      stopAiAudio();
      stopRecordingCleanup();
    };
  }, []);

  // -------------------------------------------------------------
  // AUDIO SYNTHESIS (TTS): Interviewer Speaks the Question
  // -------------------------------------------------------------
  const stopAiAudio = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsAiSpeaking(false);
  };

  const fallbackToBrowserTTS = (text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsAiSpeaking(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsAiSpeaking(true);
      utterance.onend = () => setIsAiSpeaking(false);
      utterance.onerror = () => setIsAiSpeaking(false);

      const voices = window.speechSynthesis.getVoices();
      const naturalVoice =
        voices.find(
          (v) =>
            (v.name.includes("Google") ||
              v.name.includes("Natural") ||
              v.name.includes("Guy") ||
              v.name.includes("Christopher") ||
              v.name.includes("David")) &&
            v.lang.startsWith("en")
        ) || voices.find((v) => v.lang.startsWith("en"));
      if (naturalVoice) utterance.voice = naturalVoice;

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Browser TTS failed:", e);
      setIsAiSpeaking(false);
    }
  };

  const speakQuestion = (text) => {
    stopAiAudio();
    if (!text || !text.trim()) return;

    setIsAiSpeaking(true);

    try {
      // 1. Try Neural Edge TTS via backend
      const ttsUrl = `${API_BASE}/speech/tts?text=${encodeURIComponent(text.trim())}`;
      const audio = new Audio(ttsUrl);
      audioPlayerRef.current = audio;

      audio.onplay = () => {
        setIsAiSpeaking(true);
      };

      audio.onended = () => {
        setIsAiSpeaking(false);
        audioPlayerRef.current = null;
      };

      audio.onerror = () => {
        console.warn("Backend TTS stream failed; using Web Speech API fallback");
        fallbackToBrowserTTS(text);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio autoplay blocked or failed, falling back to browser speech:", err);
          fallbackToBrowserTTS(text);
        });
      }
    } catch (err) {
      console.warn("Error playing audio:", err);
      fallbackToBrowserTTS(text);
    }
  };

  // -------------------------------------------------------------
  // MICROPHONE RECORDING & STT: Candidate Answers with Voice
  // -------------------------------------------------------------
  const stopRecordingCleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
    stopLivePreview();
  };

  const startLivePreview = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          interim += event.results[i][0].transcript;
        }
        if (interim) {
          setLiveTranscript(interim);
        }
      };

      recognition.onerror = () => {};
      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.debug("SpeechRecognition initialization skipped:", e);
    }
  };

  const stopLivePreview = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
  };

  const startRecording = async () => {
    // If AI is currently speaking, stop it immediately so mic doesn't record AI speech
    stopAiAudio();
    setAnswerInput("");
    setLiveTranscript("");
    setIsEditingTranscript(false);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      let mimeType = "audio/webm";
      if (window.MediaRecorder && MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        mimeType = "audio/webm;codecs=opus";
      } else if (window.MediaRecorder && MediaRecorder.isTypeSupported("audio/webm")) {
        mimeType = "audio/webm";
      } else if (window.MediaRecorder && MediaRecorder.isTypeSupported("audio/mp4")) {
        mimeType = "audio/mp4";
      }

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.start(250); // collect chunks every 250ms
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      startLivePreview();
    } catch (err) {
      console.error("Microphone access error:", err);
      toast.error("Microphone access was denied or is unavailable. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current || !isRecording) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopLivePreview();

    mediaRecorderRef.current.onstop = async () => {
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
      }

      const audioBlob = new Blob(audioChunksRef.current, {
        type: mediaRecorderRef.current?.mimeType || "audio/webm",
      });

      if (audioBlob.size === 0) {
        toast.error("No audio recorded. Please try speaking again.");
        setIsRecording(false);
        return;
      }

      setIsTranscribing(true);

      try {
        const formData = new FormData();
        formData.append("file", audioBlob, "recording.webm");

        const response = await fetch(`${API_BASE}/speech/transcribe`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json();
        if (!response.ok || (!data.text && !data.transcript)) {
          throw new Error(data.detail || "Transcription failed");
        }

        const transcriptionText = (data.text || data.transcript || "").trim();
        if (!transcriptionText) {
          toast.error("Could not capture clear speech. Please try answering again.");
        } else {
          setAnswerInput(transcriptionText);
          toast.success("Voice answer captured and transcribed!");
        }
      } catch (err) {
        console.error("Transcription error:", err);
        // If live transcript had anything, use it as fallback
        if (liveTranscript.trim()) {
          setAnswerInput(liveTranscript.trim());
          toast("Used real-time transcript fallback.", { icon: "ℹ️" });
        } else {
          toast.error("Transcription failed. You can re-record or type your answer.");
        }
      } finally {
        setIsTranscribing(false);
        setIsRecording(false);
      }
    };

    mediaRecorderRef.current.stop();
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    stopRecordingCleanup();
    setIsRecording(false);
    setRecordingSeconds(0);
    setLiveTranscript("");
    toast("Recording cancelled.", { icon: "⏹️" });
  };

  const formatSeconds = (total) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // -------------------------------------------------------------
  // 2. Start Interview Session
  // -------------------------------------------------------------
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
      setShowQuestionText(false); // Concealed by default as requested

      setScreen("in_progress");
      toast.success("Interview started! Listen to Question 1.");

      // Automatically speak the question out loud in voice form
      setTimeout(() => {
        speakQuestion(data.current_question);
      }, 400);
    } catch (err) {
      console.error("Interview start error:", err);
      toast.error(err.message || "Failed to start interview session");
      setScreen("lobby");
    }
  };

  // -------------------------------------------------------------
  // 3. Submit Candidate Answer (Transcribed from Mic)
  // -------------------------------------------------------------
  const handleSubmitAnswer = async (e) => {
    if (e) e.preventDefault();

    const trimmedAnswer = answerInput.trim();
    if (!trimmedAnswer) {
      toast.error("Please provide a voice answer before submitting.");
      return;
    }

    stopAiAudio();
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

      // Clear answer states for next turn
      setAnswerInput("");
      setLiveTranscript("");
      setIsEditingTranscript(false);
      setShowQuestionText(false); // Keep text hidden for the next question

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

      // Automatically speak the next question aloud in voice form
      setTimeout(() => {
        speakQuestion(data.current_question);
      }, 500);
    } catch (err) {
      console.error("Submit answer error:", err);
      toast.error(err.message || "Failed to submit answer. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // 4. Fetch final session data for completed screen
  // -------------------------------------------------------------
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

  // -------------------------------------------------------------
  // 5. Early exit / end interview
  // -------------------------------------------------------------
  const handleEndInterviewEarly = async () => {
    stopAiAudio();
    stopRecordingCleanup();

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

  // Keyboard shortcut Ctrl+Enter to submit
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
        <div
          className="pointer-events-none fixed inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #00ff99 1px, transparent 1px), linear-gradient(to bottom, #00ff99 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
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
              Pro Voice Technical Arena
            </span>
          </div>
        </nav>

        {/* Lobby Content */}
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-6 max-w-4xl mx-auto text-center">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-xs font-mono text-emerald-300 mb-6 shadow-[0_0_20px_rgba(0,255,153,0.15)]">
            <Sparkles size={14} className="text-emerald-400" />
            <span>Autonomous Voice-Driven Multi-Turn AI Mock Interview</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-4">
            Simulate A Real <span className="text-emerald-400">Technical Voice Interview</span>
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg max-w-2xl leading-relaxed mb-5">
            Pure conversational voice experience. The AI interviewer speaks questions aloud, you respond, and LangGraph evaluates in real time.
          </p>

          {/* Candidate Context Briefing Card */}
          <div className="w-full bg-[#0a0f0c] border border-emerald-500/20 rounded-2xl p-4 sm:p-8 mb-6 text-left shadow-2xl">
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
                <Volume2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200">Voice-Only Delivery</h4>
                  <p className="text-xs text-zinc-500 mt-1">Questions are spoken aloud naturally like a real human technical round.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mic size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200">Microphone Answering</h4>
                  <p className="text-xs text-zinc-500 mt-1">Speak your architecture solutions naturally. Groq Whisper transcribes accurately.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200">Stateful Evaluation</h4>
                  <p className="text-xs text-zinc-500 mt-1">LangGraph scores clarity, accuracy, and dynamically fires adaptive follow-ups.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Start Session CTA */}
          <button
            onClick={handleStartSession}
            className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-emerald-400 text-black font-extrabold text-base sm:text-lg hover:bg-emerald-300 transition-all duration-200 shadow-[0_0_35px_rgba(0,255,153,0.3)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Zap size={20} className="fill-black text-black group-hover:rotate-12 transition-transform" />
            <span>Start Voice Interview Session</span>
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
            <span className="text-xs text-zinc-500 ml-2">intervu_voice_graph_runtime</span>
          </div>

          <div className="flex flex-col items-center text-center my-6">
            <div className="w-14 h-14 border-4 border-emerald-400/20 border-t-emerald-400 rounded-full animate-spin mb-4" />
            <h3 className="text-lg font-bold text-zinc-200">Synthesizing Technical Voice Interview</h3>
            <p className="text-xs text-zinc-400 mt-1">Analyzing codebase & preparing neural audio synthesis...</p>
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
  // RENDER: Screen 3 - Voice In-Progress (Interviewer Speaks, Candidate Speaks)
  // -------------------------------------------------------------
  if (screen === "in_progress") {
    return (
      <div className="min-h-screen bg-[#050807] text-zinc-100 flex flex-col font-sans">
        {/* Top Header Bar */}
        <header className="relative z-10 shrink-0 border-b border-emerald-500/15 bg-black/40 backdrop-blur-md px-6 sm:px-10 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={handleEndInterviewEarly}
              className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs font-mono group cursor-pointer"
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
            {/* Live Audio Mode Badge */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Voice Round Active</span>
            </div>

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
          {/* {lastEvaluation && (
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
          )} */}
        <main className="mx-auto flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-3 sm:gap-6 sm:p-6 lg:flex-row lg:p-8">
          {/* Previous Evaluation Feedback (If an answer was evaluated right before) */}

          {/* ========================================================= */}
          {/* AI INTERVIEWER VOICE STAGE (Question in Voice Form)        */}
          {/* ========================================================= */}
          <div className="relative mb-4 min-w-0 flex-1 overflow-hidden rounded-2xl border border-emerald-500/20 bg-[#0a0f0c] p-4 shadow-xl sm:mb-6 sm:rounded-3xl sm:p-6 lg:p-8">
            {/* Top Question Tag & Header */}
            <div className="flex items-center justify-between gap-4 mb-6">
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

              {/* Reveal/Hide Question Text Toggle */}
              <button
                type="button"
                onClick={() => setShowQuestionText((prev) => !prev)}
                className="flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-emerald-300 bg-zinc-900/80 hover:bg-emerald-500/10 border border-zinc-800 hover:border-emerald-500/30 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                title={showQuestionText ? "Hide text to focus on voice" : "Reveal question text if you need reading assistance"}
              >
                {showQuestionText ? <EyeOff size={14} /> : <Eye size={14} />}
                <span>{showQuestionText ? "Hide Text" : "Reveal Text"}</span>
              </button>
            </div>

            {/* AI Voice Agent Centerpiece */}
            <div className="flex flex-col items-center justify-center py-6 text-center">
              {/* Animated Speaking / Listening Orb */}
                <div className="flex flex-row items-center">
              <div className="relative mb-6">
                {/* {isAiSpeaking && (
                  <div className="absolute inset-0 rounded-full bg-emerald-400/20 animate-audio-pulse scale-150 pointer-events-none" />
                  )} */}

                <div
                  className={`w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl relative z-10 ${
                    isAiSpeaking
                      ? " text-black "
                      : " border-emerald-500/30 text-emerald-400 hover:border-emerald-400"
                  }`}
                >
                  {isAiSpeaking ? (
                    // <Volume2 size={40} className="animate-pulse" />
                    <img src="moving.gif" alt="" h-58 w-58/>
                    // <Bot size={58} className="animate-pulse" />
                  ) : (
                    // <Bot size={58} className="text-zinc-400"/>
                    <img src="image.png" alt="" h-58 w-58/>
                    // <Volume2 size={36} className="text-zinc-400" />
                  )}
                </div>
              </div>

              {/* Dynamic Equalizer Wave Bars */}
              {isAiSpeaking ? (
                <div className="flex items-center gap-1.5 h-8 mb-3">
                  <div className="w-1 bg-emerald-400 rounded-full wave-bar-1" />
                  <div className="w-1 bg-emerald-300 rounded-full wave-bar-2" />
                  <div className="w-1 bg-teal-400 rounded-full wave-bar-3" />
                  <div className="w-1 bg-emerald-400 rounded-full wave-bar-4" />
                  <div className="w-1 bg-teal-300 rounded-full wave-bar-5" />
                  <div className="w-1 bg-emerald-300 rounded-full wave-bar-6" />
                  <div className="w-1 bg-emerald-400 rounded-full wave-bar-7" />
                </div>
              ) : (
                <div className="flex items-center gap-1.5 h-8 mb-3 opacity-30">
                  {/* <div className="w-1 h-2 bg-zinc-600 rounded-full" />
                  <div className="w-1 h-3 bg-zinc-600 rounded-full" />
                  <div className="w-1 h-2 bg-zinc-600 rounded-full" />
                  <div className="w-1 h-4 bg-zinc-600 rounded-full" />
                  <div className="w-1 h-2 bg-zinc-600 rounded-full" /> */}
                </div>
              )}
              </div>

              {/* Status Text */}
              <div className="mb-4">
                {isAiSpeaking ? (
                  <p className="text-base font-semibold text-emerald-300 animate-pulse flex items-center justify-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Interviewer is speaking the question aloud...
                  </p>
                ) : (
                  <p className="text-sm font-medium text-zinc-400">
                    Interviewer delivered question via voice. Ready for your answer.
                  </p>
                )}
              </div>

              {/* Question Text Concealment vs Revealed Display */}
              {showQuestionText ? (
                <div className="w-full max-w-2xl bg-black/60 border border-emerald-500/25 p-5 rounded-2xl text-left my-2 animate-in fade-in duration-200">
                  <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider block mb-1">
                    Question Transcript:
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-zinc-100 leading-snug">
                    {currentQuestion}
                  </h2>
                </div>
              ) : (
                <div className="w-full max-w-md bg-zinc-950/60 border border-zinc-800/80 px-4 py-2.5 rounded-xl text-center">
                  <span className="text-xs font-mono text-zinc-500">
                    Question text hidden (voice mode active). Listen closely or toggle "Reveal Text".
                  </span>
                </div>
              )}

              {/* Audio Controls (Replay / Pause) */}
              <div className="flex items-center gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => speakQuestion(currentQuestion)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-emerald-300 border border-zinc-700 hover:border-emerald-500/40 text-xs font-mono font-semibold transition-all cursor-pointer shadow-sm hover:scale-[1.02]"
                >
                  <RotateCcw size={14} />
                  <span>Replay Question Voice</span>
                </button>

                {isAiSpeaking && (
                  <button
                    type="button"
                    onClick={stopAiAudio}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/50 text-xs font-mono font-semibold transition-all cursor-pointer"
                  >
                    <VolumeX size={14} />
                    <span>Stop Voice</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* CANDIDATE VOICE RESPONSE (Microphone + STT Transcription)  */}
          {/* ========================================================= */}
          <div className="bg-[#070b09] border border-emerald-500/20 rounded-3xl p-6 sm:p-8 mb-6 shadow-xl flex-1 flex flex-col justify-between">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
              <span className="flex items-center gap-2 text-xs font-mono text-zinc-400 font-semibold uppercase tracking-wider">
                <Mic size={16} className={isRecording ? "text-red-400 animate-pulse" : "text-emerald-400"} />
                Candidate Voice Round
              </span>

              <button
                type="button"
                onClick={() => setAllowKeyboardFallback((prev) => !prev)}
                className="text-[11px] font-mono text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer underline"
              >
                {allowKeyboardFallback ? "Hide keyboard mode" : "Keyboard fallback"}
              </button>
            </div>

            {/* Case 1: Currently Recording Candidate Speech */}
            {isRecording ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                {/* Recording Pulse Animation */}
                <div className="relative mb-6">
                  <div className="absolute inset-0 rounded-full bg-red-500/30 animate-mic-pulse scale-150 pointer-events-none" />
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="relative z-10 w-28 h-28 rounded-full bg-red-500 hover:bg-red-600 text-white flex flex-col items-center justify-center transition-all duration-300 shadow-[0_0_40px_rgba(239,68,68,0.5)] cursor-pointer hover:scale-105"
                  >
                    <Square size={36} fill="white" />
                  </button>
                </div>

                <div className="flex items-center gap-2 font-mono text-lg font-bold text-red-400 mb-2">
                  <span className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
                  <span>Recording: {formatSeconds(recordingSeconds)}</span>
                </div>

                <p className="text-xs text-zinc-400 max-w-sm mb-6">
                  Speak clearly into your microphone explaining your design, code logic, and trade-offs. Tap the red button when finished.
                </p>

                {/* Live Captioning / Interim Preview if available */}
                {liveTranscript && (
                  <div className="w-full max-w-xl bg-black/60 border border-red-500/20 p-4 rounded-xl text-left mb-6">
                    <span className="text-[10px] font-mono text-zinc-500 block mb-1">
                      Live Speech Detection:
                    </span>
                    <p className="text-xs text-zinc-200 italic font-mono leading-relaxed">
                      "{liveTranscript}"
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="flex items-center gap-2 bg-emerald-400 text-black px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-emerald-300 transition-all shadow-lg cursor-pointer"
                  >
                    <CheckCircle2 size={16} />
                    <span>Done Speaking (Transcribe)</span>
                  </button>
                  <button
                    type="button"
                    onClick={cancelRecording}
                    className="flex items-center gap-2 bg-zinc-900 text-zinc-400 hover:text-zinc-200 px-4 py-2.5 rounded-xl text-xs font-mono border border-zinc-800 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : isTranscribing ? (
              /* Case 2: Transcribing Audio with Groq Whisper */
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Loader2 size={44} className="text-emerald-400 animate-spin mb-4" />
                <h3 className="text-base font-bold text-zinc-100">Transcribing Voice with Whisper AI...</h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-sm font-mono">
                  Processing audio stream through high-accuracy technical speech recognition...
                </p>
              </div>
            ) : answerInput ? (
              /* Case 3: Answer Transcribed - Candidate Reviews and Submits */
              <div className="space-y-4 py-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 size={14} /> Transcribed Technical Answer
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono text-zinc-500">
                      {answerInput.length} chars
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingTranscript((prev) => !prev)}
                      className="text-xs font-mono text-zinc-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 size={12} />
                      <span>{isEditingTranscript ? "Done Editing" : "Edit Text"}</span>
                    </button>
                  </div>
                </div>

                {isEditingTranscript ? (
                  <textarea
                    value={answerInput}
                    onChange={(e) => setAnswerInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={6}
                    className="w-full bg-black/60 border border-emerald-500/40 rounded-2xl p-4 font-mono text-sm text-zinc-100 leading-relaxed outline-none focus:border-emerald-400"
                    placeholder="Fine-tune your transcribed answer..."
                  />
                ) : (
                  <div className="w-full bg-black/50 border border-emerald-500/25 rounded-2xl p-5 font-mono text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                    "{answerInput}"
                  </div>
                )}

                {/* Submit & Re-record Actions */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={startRecording}
                    disabled={isSubmitting}
                    className="flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 px-4 py-2.5 rounded-xl transition-all cursor-pointer w-full sm:w-auto justify-center"
                  >
                    <RotateCcw size={14} />
                    <span>Re-record Answer with Mic</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmitAnswer}
                    disabled={isSubmitting || !answerInput.trim()}
                    className="flex items-center justify-center gap-2 bg-emerald-400 text-black px-7 py-3 rounded-xl font-bold text-sm hover:bg-emerald-300 disabled:opacity-40 transition-all shadow-[0_0_25px_rgba(0,255,153,0.3)] hover:scale-[1.02] active:scale-[0.98] w-full sm:w-auto cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>LangGraph Evaluating Answer...</span>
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
            ) : (
              /* Case 4: Idle - Candidate Ready to Start Speaking */
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <button
                  type="button"
                  onClick={startRecording}
                  className="group relative w-24 h-24 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 border-2 border-emerald-400/50 hover:border-emerald-300 text-emerald-400 flex flex-col items-center justify-center transition-all duration-300 shadow-[0_0_30px_rgba(0,255,153,0.15)] hover:scale-105 cursor-pointer mb-4"
                  title="Click to start recording your answer"
                >
                  <Mic size={36} className="group-hover:scale-110 transition-transform" />
                </button>

                <h3 className="text-base font-bold text-zinc-100 mb-1">
                  Ready to Answer? Tap the Microphone
                </h3>
                <p className="text-xs text-zinc-400 max-w-md font-mono leading-relaxed mb-4">
                  Explain your solution out loud as you would in a real technical interview. Whisper STT will transcribe your voice.
                </p>

                {/* Optional Keyboard Area fallback if enabled */}
                {allowKeyboardFallback && (
                  <div className="w-full max-w-xl mt-4 pt-4 border-t border-zinc-800">
                    <textarea
                      ref={textareaRef}
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      rows={4}
                      placeholder="Type your answer here as a fallback if your microphone is unavailable..."
                      className="w-full bg-black/50 border border-zinc-700 rounded-xl p-3 text-xs font-mono text-zinc-200 outline-none focus:border-emerald-400"
                    />
                    {answerInput.trim() && (
                      <button
                        type="button"
                        onClick={handleSubmitAnswer}
                        disabled={isSubmitting}
                        className="mt-2 bg-emerald-400 text-black px-4 py-2 rounded-lg text-xs font-bold hover:bg-emerald-300 cursor-pointer"
                      >
                        Submit Typed Answer
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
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
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-mono cursor-pointer"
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
                className="flex items-center gap-2 bg-emerald-400 text-black px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-300 transition-all shadow-lg cursor-pointer"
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
                  <span className="text-zinc-500 block mb-1">// Your Answer (Spoken & Transcribed):</span>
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
