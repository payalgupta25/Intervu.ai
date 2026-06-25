import { useState } from "react";
import Navbar from "../components/Navbar.jsx";
import Hero from "../components/Hero.jsx";
import Loader from "./Loader.jsx";

const LandingPage = () => {
  const [loading, setLoading] = useState(true);

  return (
    <div className="landing-page">
      {loading && <Loader onComplete={() => setLoading(false)} />}
      <Navbar />
      <Hero />

      <footer className="site-footer bordered-section">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="brand-mark-row">
              <div className="brand-mark">IV</div>
              <span>
                intervu.<strong>ai</strong>
              </span>
            </div>
            <p>
              AI-powered interview preparation. Practice smarter, land faster.
            </p>
          </div>
          {[
            {
              heading: "Product",
              links: ["Features", "How it Works", "Pricing", "Roadmap"],
            },
            {
              heading: "Company",
              links: ["About", "Blog", "Careers", "Contact"],
            },
            {
              heading: "Legal",
              links: ["Privacy Policy", "Terms", "Refund Policy"],
            },
          ].map((col) => (
            <div className="footer-column" key={col.heading}>
              <h5>{col.heading}</h5>
              <ul>
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <p>2026 intervu.ai. All rights reserved.</p>
          <p>Made for job seekers everywhere</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
