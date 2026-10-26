import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import PracticeSession, { PracticeNotice } from "../components/practice/PracticeSession";
import QuestionGenerationGraph from "../components/practice/QuestionGenerationGraph";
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
      const [graphProgress, setGraphProgress] = useState({});
  const [error, setError] = useState("");


  // --------------------------------------------------
  // FETCH QUESTIONS
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    async function loadQuestions() {
      setLoading(true);
      setLoadingMessage("Loading questions...");
      setBank(null);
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
        setGraphProgress({});
        const response = await fetch(
          `${API}/practice/generate/${encodeURIComponent(skill)}`,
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
              setBank(event.data);
              completed = true;
            }
          }

          if (done) break;
        }
        if (!completed) throw new Error("Question generation ended before returning questions.");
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

  if (loading) {
    return loadingMessage === "Generating questions..."
      ? <QuestionGenerationGraph progress={graphProgress} skill={skill} />
      : <PracticeNotice loading title="Loading your question set" message="Checking your saved questions." />;
  }
  if (error) return <PracticeNotice title="Could not prepare questions" message={error} onBack={() => navigate("/practice")} />;
  if (!questions.length) return <PracticeNotice title="No questions yet" message="No questions are available for this skill." onBack={() => navigate("/practice")} />;
  return <PracticeSession key={skill} title={skill} questions={questions} onBack={() => navigate("/practice")} onExport={downloadPDF} />;
}
