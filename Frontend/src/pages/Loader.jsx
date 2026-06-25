import { useMemo, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

const Loader = ({ onComplete }) => {
  const loaderRef = useRef(null);
  const progressRef = useRef(null);
  const counterRef = useRef(null);
  const particles = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        id: i,
        size: 2 + ((i * 7) % 5),
        opacity: 0.5 + (((i * 11) % 5) * 0.1),
        left: `${(i * 37) % 100}%`,
        top: `${(i * 23) % 100}%`,
        color: i % 3 === 0 ? "#22c55e" : i % 3 === 1 ? "#4ade80" : "#86efac",
      })),
    []
  );

  useGSAP(() => {
    const tl = gsap.timeline({
      onComplete: () => onComplete?.(),
    });

    // Animate counter 0 → 100
    const counter = { val: 0 };
    tl.to(
      counter,
      {
        val: 100,
        duration: 2.2,
        ease: "power2.inOut",
        onUpdate: () => {
          if (counterRef.current)
            counterRef.current.textContent = Math.round(counter.val) + "%";
        },
      },
      0
    )
      // Progress bar
      .to(progressRef.current, { scaleX: 1, duration: 2.2, ease: "power2.inOut" }, 0)
      // Logo reveal
      .from(
        ".loader-logo",
        {
          filter: "blur(30px)",
          opacity: 0,
          scale: 0.5,
          letterSpacing: "80px",
          duration: 1.6,
          ease: "expo.out",
        },
        0
      )
      // Particles float up
      .from(
        ".loader-particle",
        {
          y: 60,
          opacity: 0,
          scale: 0,
          stagger: 0.08,
          duration: 1,
          ease: "back.out(2)",
        },
        0.3
      )
      // Glow pulse
      .to(".loader-logo", { textShadow: "0 0 60px #22c55e, 0 0 120px #22c55e44", duration: 0.5 }, 2)
      .to(".loader-logo", { scale: 1.04, duration: 0.25, yoyo: true, repeat: 1 }, 2.3)
      // Curtain exit — slide up
      .to(
        loaderRef.current,
        {
          yPercent: -100,
          duration: 0.9,
          ease: "power4.inOut",
          delay: 0.4,
        },
        2.8
      );
  }, []);

  return (
    <div
      ref={loaderRef}
      className="loader"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "#050A14",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* Ambient grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(34,197,94,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.04) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          pointerEvents: "none",
        }}
      />

      {/* Floating particles */}
      {particles.map((particle) => (
        <span
          key={particle.id}
          className="loader-particle"
          style={{
            position: "absolute",
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            borderRadius: "50%",
            background: particle.color,
            opacity: particle.opacity,
            left: particle.left,
            top: particle.top,
          }}
        />
      ))}

      {/* Logo */}
      <div
        className="loader-logo"
        style={{
          textAlign: "center",
          marginBottom: "48px",
          fontFamily: "'Inter', sans-serif",
          fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
          fontWeight: 800,
          color: "#ffffff",
          letterSpacing: "-0.02em",
        }}
      >
        intervu.<span style={{ color: "#22c55e" }}>ai</span>
      </div>

      {/* Progress bar track */}
      <div
        style={{
          width: "280px",
          height: "2px",
          background: "rgba(34,197,94,0.15)",
          borderRadius: "2px",
          overflow: "hidden",
          marginBottom: "20px",
        }}
      >
        <div
          ref={progressRef}
          style={{
            width: "100%",
            height: "100%",
            background: "linear-gradient(90deg, #16a34a, #22c55e, #4ade80)",
            borderRadius: "2px",
            transformOrigin: "left",
            transform: "scaleX(0)",
            boxShadow: "0 0 12px #22c55e88",
          }}
        />
      </div>

      {/* Counter */}
      <span
        ref={counterRef}
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: "13px",
          fontWeight: 500,
          color: "#22c55e",
          letterSpacing: "0.1em",
        }}
      >
        0%
      </span>
    </div>
  );
};

export default Loader;
