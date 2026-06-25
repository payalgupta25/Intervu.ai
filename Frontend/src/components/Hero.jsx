import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";

gsap.registerPlugin(ScrollTrigger);

const roles = ["Software Engineer", "Product Manager", "Data Scientist", "Frontend Dev", "ML Engineer"];

const featureCards = [
  {
    icon: "CV",
    title: "Resume Intelligence",
    desc: "Upload a resume and get interview questions calibrated to real experience, seniority, and target role.",
  },
  {
    icon: "AI",
    title: "Question Generator",
    desc: "Generate 50 to 100 focused questions across technical, behavioral, project, and role-specific rounds.",
  },
  {
    icon: "MO",
    title: "Mock Interviews",
    desc: "Practice in timed sessions with structured prompts, answer tracking, and a clear readiness score.",
  },
  {
    icon: "FB",
    title: "Detailed Feedback",
    desc: "See what worked, what missed the mark, and how to improve clarity, depth, confidence, and structure.",
  },
  {
    icon: "RD",
    title: "Role Dashboards",
    desc: "Track progress by skill area and quickly spot the topics that need more revision before interview day.",
  },
  {
    icon: "QA",
    title: "AI Mentor Chat",
    desc: "Ask follow-up questions, simplify hard concepts, and revise weak answers with a guided interview mentor.",
  },
];

const steps = [
  { n: "01", title: "Upload Resume", desc: "Add your resume and the exact role you are targeting." },
  { n: "02", title: "Generate Set", desc: "Get a curated question bank tailored to your profile." },
  { n: "03", title: "Practice Live", desc: "Run mocks, refine answers, and ask doubts in one place." },
  { n: "04", title: "Review Report", desc: "Use your scorecard to fix gaps before the real interview." },
];

const useTypewriter = (words, speed = 70, pause = 1700) => {
  const [display, setDisplay] = useState("");
  const [wordIndex, setWordIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const currentWord = words[wordIndex];
    const timer = window.setTimeout(() => {
      if (!deleting) {
        const next = currentWord.slice(0, charIndex + 1);
        setDisplay(next);

        if (next.length === currentWord.length) {
          window.setTimeout(() => setDeleting(true), pause);
        } else {
          setCharIndex((index) => index + 1);
        }
        return;
      }

      const next = currentWord.slice(0, charIndex - 1);
      setDisplay(next);

      if (next.length === 0) {
        setDeleting(false);
        setWordIndex((index) => (index + 1) % words.length);
        setCharIndex(0);
      } else {
        setCharIndex((index) => index - 1);
      }
    }, deleting ? speed / 2 : speed);

    return () => window.clearTimeout(timer);
  }, [charIndex, deleting, pause, speed, wordIndex, words]);

  return display;
};

const Counter = ({ end, suffix = "" }) => {
  const ref = useRef(null);

  useEffect(() => {
    const value = { current: 0 };
    gsap.to(value, {
      current: end,
      duration: 1.8,
      ease: "power2.out",
      delay: 0.5,
      onUpdate: () => {
        if (ref.current) ref.current.textContent = `${Math.round(value.current)}${suffix}`;
      },
    });
  }, [end, suffix]);

  return <span ref={ref}>0{suffix}</span>;
};

const ScoreBar = ({ label, pct }) => (
  <div className="score-bar">
    <div className="score-bar-top">
      <span>{label}</span>
      <strong>{pct}%</strong>
    </div>
    <div className="score-track">
      <span style={{ width: `${pct}%` }} />
    </div>
  </div>
);

const Hero = () => {
  const cardRef = useRef(null);
  const typed = useTypewriter(useMemo(() => roles, []));

  useGSAP(() => {
    gsap.from(".animate-in", {
      opacity: 0,
      y: 24,
      stagger: 0.08,
      duration: 0.75,
      ease: "power3.out",
    });

    gsap.from(".hero-dashboard", {
      opacity: 0,
      y: 28,
      scale: 0.98,
      duration: 0.85,
      delay: 0.2,
      ease: "power3.out",
    });

    gsap.from(".feature-card", {
      scrollTrigger: { trigger: ".features-section", start: "top 78%" },
      opacity: 0,
      y: 28,
      stagger: 0.08,
      duration: 0.65,
      ease: "power3.out",
    });

    gsap.from(".step-card", {
      scrollTrigger: { trigger: ".steps-section", start: "top 78%" },
      opacity: 0,
      y: 24,
      stagger: 0.08,
      duration: 0.65,
      ease: "power3.out",
    });
  }, []);

  const handleMouseMove = (event) => {
    if (!cardRef.current || window.innerWidth < 900) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / rect.width;
    const y = (event.clientY - rect.top - rect.height / 2) / rect.height;

    gsap.to(cardRef.current, {
      rotateY: x * 5,
      rotateX: -y * 4,
      duration: 0.35,
      ease: "power2.out",
      transformPerspective: 900,
    });
  };

  const resetTilt = () => {
    gsap.to(cardRef.current, { rotateY: 0, rotateX: 0, duration: 0.45, ease: "power2.out" });
  };

  return (
    <main>
      <section className="hero-section page-section">
        <div className="hero-copy">
          <div className="eyebrow animate-in">AI-powered interview prep</div>
          <h1 className="animate-in">
            Ace every interview as a <span>{typed}</span>
          </h1>
          <p className="hero-lede animate-in">
            Upload your resume, generate targeted questions, practice mock interviews, and get
            honest AI feedback until your answers feel clear and ready.
          </p>
          <div className="hero-actions animate-in">
            <Link to="/prep" className="button button-primary">
              Start for free
            </Link>
            <Link to="/intervu" className="button button-secondary">
              Take mock interview
            </Link>
          </div>
          <div className="hero-stats animate-in" aria-label="Platform metrics">
            {[
              { num: 10, suffix: "k+", label: "Candidates helped" },
              { num: 94, suffix: "%", label: "Report clarity" },
              { num: 48, suffix: "h", label: "Prep sprint" },
            ].map((stat) => (
              <div className="stat-card" key={stat.label}>
                <strong>
                  <Counter end={stat.num} suffix={stat.suffix} />
                </strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hero-visual" onMouseMove={handleMouseMove} onMouseLeave={resetTilt}>
          <div className="hero-dashboard bordered-box" ref={cardRef}>
            <div className="dashboard-header">
              <span>Performance Dashboard</span>
              <strong>Live</strong>
            </div>
            <div className="score-summary bordered-box">
              <div className="score-circle">
                <span>85</span>
                <small>/100</small>
              </div>
              <div>
                <h3>Interview ready</h3>
                <p>Top 15% readiness for this role based on your latest mock.</p>
              </div>
            </div>
            <div className="score-list">
              <ScoreBar label="Communication" pct={92} />
              <ScoreBar label="Problem Solving" pct={85} />
              <ScoreBar label="System Design" pct={74} />
              <ScoreBar label="Behavioral" pct={68} />
            </div>
            <div className="latest-mock bordered-box">
              <span>
                <small>Last mock</small>
                Frontend Dev Interview
              </span>
              <strong>82</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="logo-strip bordered-section">
        <p>Trusted by candidates preparing for</p>
        <div>
          {["Google", "Microsoft", "Amazon", "Meta", "Netflix", "Tesla"].map((name) => (
            <span className="bordered-chip" key={name}>
              {name}
            </span>
          ))}
        </div>
      </section>

      <section className="features-section page-section">
        <div className="section-heading">
          <p className="eyebrow">Core features</p>
          <h2>Defined tools for serious interview prep</h2>
        </div>
        <div className="feature-grid">
          {featureCards.map((feature) => (
            <article className="feature-card bordered-box" key={feature.title}>
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="steps-section page-section">
        <div className="section-heading">
          <p className="eyebrow">How it works</p>
          <h2>From upload to interview confidence</h2>
        </div>
        <div className="steps-grid">
          {steps.map((step) => (
            <article className="step-card bordered-box" key={step.n}>
              <span>{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cta-section page-section">
        <div className="cta-panel bordered-box">
          <div>
            <p className="eyebrow">Ready when you are</p>
            <h2>Build answers that sound prepared, not memorized.</h2>
          </div>
          <Link to="/prep" className="button button-primary">
            Start preparing
          </Link>
        </div>
      </section>
    </main>
  );
};

export default Hero;
