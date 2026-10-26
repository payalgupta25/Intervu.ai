import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Download, Eye, FileText } from "lucide-react";
import "./practice.css";

// Fit to the actual space left by the viewport, including phone browser chrome.
// Once the readable minimum is reached, paginate instead of clipping any text.
function FittedContent({ text, answer }) {
  const area = useRef(null);
  const probe = useRef(null);
  const [layout, setLayout] = useState({ pages: [text], fontSize: 18 });
  const [page, setPage] = useState(0);

  useLayoutEffect(() => {
    const element = area.current;
    const measure = probe.current;
    const fit = () => {
      const height = element.clientHeight - 2;
      const width = element.clientWidth;
      if (height <= 0 || width <= 0) return;
      measure.style.width = `${width}px`;
      const fits = (value, size) => {
        measure.style.fontSize = `${size}px`;
        measure.textContent = value;
        return measure.offsetHeight <= height;
      };
      const minimum = answer ? 15 : 18;
      let size = answer ? 21 : Math.min(38, Math.max(24, width / 20));
      while (size > minimum && !fits(text, size)) size = Math.max(minimum, size - 1);
      const pages = [];
      if (fits(text, size)) {
        pages.push(text);
      } else {
        // Character boundaries also handle code, URLs, and unbroken strings.
        let remaining = text;
        while (remaining.length) {
          let low = 1;
          let high = remaining.length;
          let count = 1;
          while (low <= high) {
            const middle = Math.floor((low + high) / 2);
            if (fits(remaining.slice(0, middle), size)) {
              count = middle;
              low = middle + 1;
            } else high = middle - 1;
          }
          if (count < remaining.length) {
            const boundary = remaining.slice(0, count).search(/\s+\S*$/);
            if (boundary > count / 2) count = boundary;
          }
          pages.push(remaining.slice(0, count));
          remaining = remaining.slice(count);
        }
      }
      measure.textContent = "";
      setLayout({ pages, fontSize: size });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    fit();
    document.fonts?.ready.then(() => { if (element.isConnected) fit(); });
    return () => observer.disconnect();
  }, [text, answer]);

  const activePage = Math.min(page, layout.pages.length - 1);
  return (
    <div className={`practice-content ${answer ? "practice-answer" : "practice-question"}`}>
      <div className="practice-text-area" ref={area}>
        <div className="practice-text" style={{ fontSize: layout.fontSize }} aria-live="polite">{layout.pages[activePage]}</div>
        <div ref={probe} className="practice-text practice-probe" aria-hidden="true" />
      </div>
      <div className="practice-page-controls">
        {layout.pages.length > 1 && <>
          <button type="button" aria-label="Previous text page" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}><ChevronLeft size={17} /></button>
          <span>{answer ? "Answer" : "Question"} page {activePage + 1} of {layout.pages.length}</span>
          <button type="button" aria-label="Next text page" disabled={activePage === layout.pages.length - 1} onClick={() => setPage(activePage + 1)}><ChevronRight size={17} /></button>
        </>}
      </div>
    </div>
  );
}

function answerText(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(answerText).join("\n\n");
  if (value && typeof value === "object") return Object.entries(value).map(([key, item]) => `${key.replaceAll("_", " ")}: ${answerText(item)}`).join("\n\n");
  return value == null ? "No reference answer is available for this question." : String(value);
}

export default function PracticeSession({ title, questions, onBack, onExport, warning }) {
  const [current, setCurrent] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const item = questions[current];
  const goTo = (index) => {
    setCurrent(index);
    setRevealed(false);
  };
  return (
    <main className="practice-shell">
      <div className="practice-frame">
        <header className="practice-nav">
          <button type="button" onClick={onBack}><ArrowLeft size={17} /><span>All sections</span></button>
          <span className="practice-brand">intervu<span>.ai</span></span>
          {onExport ? <button type="button" onClick={onExport}><Download size={16} /><span>Export PDF</span></button> : <span className="practice-nav-spacer" />}
        </header>
        <section className="practice-window" aria-label={`${title} practice`}>
          <header className="practice-window-header">
            <div className="practice-title"><FileText size={16} /><h1>{title}</h1></div>
            <span className="practice-count">{current + 1} / {questions.length}</span>
          </header>
          <div className="practice-progress" role="progressbar" aria-label="Question progress" aria-valuenow={current + 1} aria-valuemin={0} aria-valuemax={questions.length}><span style={{ width: `${((current + 1) / questions.length) * 100}%` }} /></div>
          {warning && <p className="practice-warning" role="status">Your questions are ready. Saving this set failed; you can still practice.</p>}
          <div className="practice-card">
            <div className="practice-eyebrow"><span>QUESTION {String(current + 1).padStart(2, "0")}</span><span>{revealed ? "REFERENCE ANSWER" : "YOUR TURN"}</span></div>
            <FittedContent key={`${current}-${revealed}`} text={revealed ? answerText(item.answer) : String(item.question || "Untitled question")} answer={revealed} />
            <div className="practice-reveal-row">
              <button className="practice-reveal" type="button" aria-pressed={revealed} onClick={() => setRevealed(!revealed)}><Eye size={17} />{revealed ? "Show question" : "Reveal answer"}</button>
              <span className="practice-hint">{revealed ? "Compare with your approach." : "Think it through before revealing."}</span>
            </div>
          </div>
          <footer className="practice-footer">
            <button type="button" disabled={current === 0} onClick={() => goTo(current - 1)}><ArrowLeft size={17} /><span>Previous</span></button>
            <span className="practice-footer-count">{current + 1} of {questions.length}</span>
            <button className="practice-next" type="button" disabled={current === questions.length - 1} onClick={() => goTo(current + 1)}><span>Next question</span><ArrowRight size={17} /></button>
          </footer>
        </section>
      </div>
    </main>
  );
}

export function PracticeNotice({ title, message, onBack, loading = false }) {
  return <main className="practice-shell practice-notice"><section role={loading ? "status" : undefined} aria-live="polite">
    {loading && <div className="practice-spinner" />}
    <h1>{title}</h1><p>{message}</p>
    {onBack && <button type="button" onClick={onBack}><ArrowLeft size={16} />All sections</button>}
  </section></main>;
}
