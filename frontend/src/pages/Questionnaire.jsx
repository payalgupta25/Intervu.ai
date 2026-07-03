import { useCallback, useEffect, useState, useMemo } from "react";
import jsPDF from "jspdf";
import "./Questionnaire.css";
import { supabase } from "../lib/supabaseClient";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const DIFFICULTY_ORDER = { Easy: 0, Medium: 1, Hard: 2 };

export default function Questionnaire() {

  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [reviewedTotal, setReviewedTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setUser(user || null);
      setAuthLoading(false);
    };

    loadProfile();
  }, []);

  const userId = user?.id;

  const fetchQuestions = useCallback(async (id = userId) => {
    if (!id) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/questions/${id}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Couldn't load questions");
      }
      const data = await res.json();
      setCategories(data.categories || []);
      setTotal(data.total || 0);
      setReviewedTotal(data.reviewed_total || 0);

      if (data.categories?.length) {
        setExpanded((prev) => {
          if (Object.keys(prev).length) return prev;
          const first = {};
          first[data.categories[0].category] = true;
          return first;
        });
      }
    } catch (err) {
      setError(err.message || "Couldn't load questions. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!authLoading && userId) {
      const timer = setTimeout(() => fetchQuestions(userId), 0);
      return () => clearTimeout(timer);
    }
  }, [authLoading, fetchQuestions, userId]);

  async function handleGenerate() {
    if (!userId) {
      setError("Please log in again before generating questions.");
      return;
    }

    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/questions/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Generation failed");
      }
      await fetchQuestions(userId);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  function toggleCategory(category) {
    setExpanded((prev) => ({ ...prev, [category]: !prev[category] }));
  }

  async function patchQuestion(id, patch) {
    // optimistic update
    setCategories((prev) =>
      prev.map((cat) => ({
        ...cat,
        questions: cat.questions.map((q) =>
          q.id === id ? { ...q, ...patch } : q
        ),
      }))
    );

    try {
      await fetch(`${API_BASE}/questions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (patch.reviewed === true) {
        setReviewedTotal((prev) => Math.min(prev + 1, total));
      }
    } catch {
      // silent fail, optimistic state stays; next fetch will reconcile
    }
  }

  function exportPDF() {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 48;
    const maxWidth = pageWidth - margin * 2;
    let y = margin;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Interview Question Bank", margin, y);
    y += 28;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`${total} questions - generated from resume`, margin, y);
    doc.setTextColor(0);
    y += 30;

    categories.forEach((cat) => {
      if (y > 740) {
        doc.addPage();
        y = margin;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text(cat.category, margin, y);
      y += 10;
      doc.setDrawColor(200);
      doc.line(margin, y, pageWidth - margin, y);
      y += 20;

      cat.questions.forEach((q, idx) => {
        const qLines = doc.splitTextToSize(
          `${idx + 1}. [${q.difficulty}] ${q.question_text}`,
          maxWidth
        );
        const aLines = doc.splitTextToSize(`Answer: ${q.answer_text}`, maxWidth);

        const blockHeight = qLines.length * 14 + aLines.length * 13 + 20;
        if (y + blockHeight > 780) {
          doc.addPage();
          y = margin;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text(qLines, margin, y);
        y += qLines.length * 14 + 4;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(80);
        doc.text(aLines, margin, y);
        doc.setTextColor(0);
        y += aLines.length * 13 + 16;
      });

      y += 10;
    });

    doc.save("interview-question-bank.pdf");
  }

  const overallPct = total ? Math.round((reviewedTotal / total) * 100) : 0;

  if (authLoading || loading) {
    return <div className="qb-shell qb-loading">Loading question bank…</div>;
  }

  return (
    <div className="qb-shell">
      <header className="qb-header">
        <div>
          <h1>Question Bank</h1>
          <p className="qb-subtitle">
            Generated one-time from your resume. Tap a card to reveal the answer.
          </p>
        </div>
        <div className="qb-header-actions">
          <button
            className="qb-btn qb-btn-ghost"
            onClick={exportPDF}
            disabled={!total}
          >
            Export PDF
          </button>
          <button
            className="qb-btn qb-btn-primary"
            onClick={handleGenerate}
            disabled={generating}
          >
            {generating
              ? "Generating…"
              : total
              ? "Regenerate"
              : "Generate Questions"}
          </button>
        </div>
      </header>

      {error && <div className="qb-error">{error}</div>}

      {total > 0 && (
        <div className="qb-overview">
          <div className="qb-stat">
            <span className="qb-stat-value">{total}</span>
            <span className="qb-stat-label">Total questions</span>
          </div>
          <div className="qb-stat">
            <span className="qb-stat-value">{reviewedTotal}</span>
            <span className="qb-stat-label">Reviewed</span>
          </div>
          <div className="qb-stat">
            <span className="qb-stat-value">{categories.length}</span>
            <span className="qb-stat-label">Categories</span>
          </div>
          <div className="qb-progress-wrap">
            <div className="qb-progress-track">
              <div
                className="qb-progress-fill"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <span className="qb-progress-label">{overallPct}% complete</span>
          </div>
        </div>
      )}

      {!total && !generating && (
        <div className="qb-empty">
          <p>No questions yet. Generate your question bank from your resume.</p>
        </div>
      )}

      <div className="qb-categories">
        {categories.map((cat) => (
          <CategoryAccordion
            key={cat.category}
            category={cat}
            isOpen={!!expanded[cat.category]}
            onToggle={() => toggleCategory(cat.category)}
            onPatch={patchQuestion}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryAccordion({ category, isOpen, onToggle, onPatch }) {
  const pct = category.total
    ? Math.round((category.reviewed / category.total) * 100)
    : 0;

  const sorted = useMemo(
    () =>
      [...category.questions].sort(
        (a, b) => DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty]
      ),
    [category.questions]
  );

  return (
    <section className={`qb-accordion ${isOpen ? "qb-open" : ""}`}>
      <button className="qb-accordion-head" onClick={onToggle}>
        <span className="qb-dot" />
        <span className="qb-accordion-title">{category.category}</span>
        <span className="qb-badge">{category.total} questions</span>
        <div className="qb-mini-progress">
          <div className="qb-mini-progress-track">
            <div
              className="qb-mini-progress-fill"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span>{pct}%</span>
        </div>
        <span className={`qb-chevron ${isOpen ? "qb-chevron-open" : ""}`}>
          ▶
        </span>
      </button>

      {isOpen && (
        <div className="qb-card-grid">
          {sorted.map((q) => (
            <FlipCard key={q.id} question={q} onPatch={onPatch} />
          ))}
        </div>
      )}
    </section>
  );
}

function FlipCard({ question, onPatch }) {
  const [flipped, setFlipped] = useState(false);

  function handleFlip() {
    const next = !flipped;
    setFlipped(next);
    if (next && !question.reviewed) {
      onPatch(question.id, { reviewed: true });
    }
  }

  function rate(e, value) {
    e.stopPropagation();
    onPatch(question.id, { confidence: value });
  }

  return (
    <div
      className={`qb-flip-outer ${flipped ? "qb-flipped" : ""}`}
      onClick={handleFlip}
    >
      <div className="qb-flip-inner">
        <div className={`qb-flip-face qb-flip-front diff-${question.difficulty?.toLowerCase()}`}>
          <div className="qb-card-top">
            <span className={`qb-diff-badge diff-${question.difficulty?.toLowerCase()}`}>
              {question.difficulty}
            </span>
            {question.reviewed && <span className="qb-reviewed-check">✓</span>}
          </div>
          <p className="qb-question-text">{question.question_text}</p>
          {question.source_tag && (
            <span className="qb-source-tag">based on: {question.source_tag}</span>
          )}
          <span className="qb-flip-hint">tap to reveal answer</span>
        </div>

        <div className="qb-flip-face qb-flip-back">
          <p className="qb-answer-text">{question.answer_text}</p>
          <div className="qb-confidence-row" onClick={(e) => e.stopPropagation()}>
            <span className="qb-confidence-label">How confident?</span>
            <div className="qb-confidence-stars">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  className={`qb-star ${
                    (question.confidence || 0) >= v ? "qb-star-active" : ""
                  }`}
                  onClick={(e) => rate(e, v)}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <span className="qb-flip-hint">tap to go back</span>
        </div>
      </div>
    </div>
  );
}
