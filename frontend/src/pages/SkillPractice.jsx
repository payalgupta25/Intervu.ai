import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Download, ChevronDown, ChevronUp } from "lucide-react";
import jsPDF from "jspdf";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
console.log("api",API);
const PAGE_BOTTOM_LIMIT = 270; // slightly safer margin than 260
const PAGE_HEIGHT = 297; // A4 in mm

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
  console.log("param",skill);
  const navigate = useNavigate();

  const [bank, setBank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadQuestions() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `${API}/practice/${encodeURIComponent(skill)}`,

          { signal: controller.signal }
        );
        console.log("url",`${API}/practice/${encodeURIComponent(skill)}`);

        if (!response.ok) {
          const body = await response.text().catch(() => "");
          throw new Error(`Failed to fetch questions (${response.status}): ${body}`);
        }

        const data = await response.json();
        console.log("Response:", data);
        setBank(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(err);
          setError(err.message || "Something went wrong.");
        }
      } finally {
        setLoading(false);
        
      }
    }

    loadQuestions();
    // return () => controller.abort();
  }, [skill]);

  function toggle(index) {
    setOpened((prev) => ({ ...prev, [index]: !prev[index] }));
  }

    function downloadPDF() {
    if (questions.length === 0) return;

    const pdf = new jsPDF();
    let y = 20;

    pdf.setFontSize(20);
    y = addTextWithPageBreak(pdf, `${skill} Interview Questions`, 20, y, 15);

    questions.forEach((q, index) => {
        const question = q?.question ?? "Untitled question";
        const answer = q?.answer ?? "No answer provided.";

        if (y > PAGE_BOTTOM_LIMIT) {
        pdf.addPage();
        y = 20;
        }

        pdf.setFontSize(14);
        const qLines = pdf.splitTextToSize(`${index + 1}. ${question}`, 175);
        y = addTextWithPageBreak(pdf, qLines, 15, y, 7);

        y += 3;
        pdf.setFontSize(11);
        const aLines = pdf.splitTextToSize(answer, 175);
        y = addTextWithPageBreak(pdf, aLines, 20, y, 6);

        y += 8;
    });

    pdf.save(`${skill}-interview-questions.pdf`);
    }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-xl">
        Generating Interview Knowledge...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-red-400 gap-4">
        <p>{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="text-slate-400 hover:text-white flex items-center gap-2"
        >
          <ArrowLeft size={18} /> Back
        </button>
      </div>
    );
  }

  // Safely extract questions array regardless of backend structure
const questions = 
  bank?.question_bank?.questions ?? 
  bank?.questions ?? 
  [];

const totalQuestions = 
  bank?.question_bank?.total_questions ?? 
  questions.length;

  return (
    <div className="min-h-screen bg-slate-950 text-white px-10 py-10">
      <div className="flex items-center justify-between mb-10">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <button
          onClick={downloadPDF}
          disabled={questions.length === 0}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 hover:bg-indigo-500 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download size={18} />
          Download PDF
        </button>
      </div>

      <h1 className="text-5xl font-bold capitalize mb-2">{bank?.skill_name || skill}</h1>

      <p className="text-slate-400 mb-10">
        {bank?.question_bank?.total_questions ?? bank?.question_bank?.questions.length} Interview Questions
      </p>

      {questions.length === 0 ? (
        <p className="text-slate-400">No questions available for this skill yet.</p>
      ) : (
        <div className="space-y-5">
          {questions.map((item, index) => (
            <div key={index} className="rounded-2xl border border-slate-800 bg-slate-900">
              <button
                onClick={() => toggle(index)}
                aria-expanded={!!opened[index]}
                className="w-full flex justify-between items-center p-6 text-left"
              >
                <div>
                  <h2 className="text-xl font-semibold">
                    {index + 1}. {item.question}
                  </h2>
                  <span
                    className={`inline-block mt-3 text-xs px-3 py-1 rounded-full ${
                      item.source === "graph" ? "bg-emerald-600" : "bg-indigo-600"
                    }`}
                  >
                    {item.source}
                  </span>
                </div>
                {opened[index] ? <ChevronUp /> : <ChevronDown />}
              </button>

              {opened[index] && (
                <div className="border-t border-slate-800 p-6 whitespace-pre-wrap leading-7 text-slate-300">
                  {item.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}