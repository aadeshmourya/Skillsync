import { Link } from "react-router-dom";
import { ArrowRight, Zap, BarChart3, Briefcase } from "lucide-react";

const FEATURES = [
  { icon: Zap,        title: "OTP Login",       desc: "Passwordless. Secure. One email is all you need." },
  { icon: BarChart3,  title: "ATS Scoring",      desc: "Semantic AI scores your resume against real job listings." },
  { icon: Briefcase,  title: "Track Everything", desc: "Applied → Interview → Offer. One dashboard, zero chaos." },
];

const Landing = () => (
  <div style={{ background: "var(--bg)", minHeight: "100vh", display: "flex", flexDirection: "column" }}>

    {/* Nav */}
    <nav
      style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-card)" }}
      className="px-12 py-5 flex justify-between items-center"
    >
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.25rem", letterSpacing: "-0.03em", color: "var(--text-primary)" }}>
        Skill<span style={{ color: "var(--accent)" }}>Sync</span>
      </span>
      <div className="flex items-center gap-4">
        <Link to="/login" className="btn-ghost px-5 py-2 text-sm" style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}>
          Sign in
        </Link>
      </div>
    </nav>

    {/* Hero */}
    <section className="flex-1 flex items-center px-12 py-20">
      <div className="max-w-6xl mx-auto w-full grid md:grid-cols-2 gap-20 items-center">

        {/* Left */}
        <div className="fade-up">
          <span
            style={{
              display: "inline-block",
              background: "var(--accent-dim)",
              border: "1px solid var(--accent-glow)",
              color: "var(--accent)",
              fontSize: "0.72rem",
              fontFamily: "var(--font-display)",
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              padding: "4px 12px",
              borderRadius: "20px",
              marginBottom: "24px",
            }}
          >
            AI-Powered · Resume Intelligence
          </span>

          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.5rem, 5vw, 3.8rem)",
              fontWeight: 800,
              letterSpacing: "-0.04em",
              lineHeight: 1.05,
              color: "var(--text-primary)",
              marginBottom: "24px",
            }}
          >
            Land the job.<br />
            <span style={{ color: "var(--accent)" }}>Not just apply.</span>
          </h2>

          <p style={{ color: "var(--text-secondary)", fontSize: "1.05rem", lineHeight: 1.7, marginBottom: "36px", maxWidth: "480px" }}>
            SkillSync scrapes live government and public job feeds, scores your
            resume with semantic AI, and tracks every application — all in one place.
          </p>

          <div className="flex gap-4">
            <Link
              to="/login"
              className="btn-primary px-7 py-3 flex items-center gap-2 text-sm"
              style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
            >
              Get started <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        {/* Right — score card */}
        <div className="fade-up-2">
          <div
            className="card-elevated glow-pulse p-8"
            style={{ border: "1px solid var(--accent-glow)" }}
          >
            <p style={{ color: "var(--text-muted)", fontSize: "0.72rem", fontFamily: "var(--font-display)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "24px" }}>
              Live ATS Match Score
            </p>

            {/* Score ring */}
            <div className="flex items-center gap-8 mb-8">
              <div
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: "50%",
                  border: "3px solid var(--accent)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  boxShadow: "0 0 32px var(--accent-glow)",
                }}
              >
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.8rem", color: "var(--accent)" }}>82%</span>
              </div>
              <div className="space-y-2">
                {[
                  { label: "Skill Alignment",   score: 91 },
                  { label: "Experience Match",   score: 78 },
                  { label: "Keyword Coverage",   score: 74 },
                ].map(({ label, score }) => (
                  <div key={label}>
                    <div className="flex justify-between mb-1" style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                      <span>{label}</span><span style={{ color: "var(--text-primary)" }}>{score}%</span>
                    </div>
                    <div style={{ height: 3, background: "var(--border)", borderRadius: 2 }}>
                      <div style={{ width: `${score}%`, height: "100%", background: "var(--accent)", borderRadius: 2, transition: "width 1s ease" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{ borderTop: "1px solid var(--border)", paddingTop: "20px" }}
              className="space-y-2"
            >
              {["Python", "FastAPI", "MongoDB"].map((skill) => (
                <span
                  key={skill}
                  style={{
                    display: "inline-block",
                    marginRight: 6,
                    background: "var(--accent-dim)",
                    border: "1px solid var(--accent-glow)",
                    color: "var(--accent)",
                    fontSize: "0.7rem",
                    fontFamily: "var(--font-display)",
                    fontWeight: 600,
                    padding: "3px 10px",
                    borderRadius: "4px",
                  }}
                >
                  ✓ {skill}
                </span>
              ))}
              <span
                style={{
                  display: "inline-block",
                  marginRight: 6,
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  color: "var(--text-muted)",
                  fontSize: "0.7rem",
                  fontFamily: "var(--font-display)",
                  padding: "3px 10px",
                  borderRadius: "4px",
                }}
              >
                ⚠ Add Docker
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Features strip */}
    <section style={{ borderTop: "1px solid var(--border)" }} className="px-12 py-16">
      <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6">
        {FEATURES.map(({ icon: Icon, title, desc }, i) => (
          <div key={title} className={`card p-6 fade-up-${i + 1}`}>
            <div
              style={{
                width: 36,
                height: 36,
                background: "var(--accent-dim)",
                border: "1px solid var(--accent-glow)",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "16px",
              }}
            >
              <Icon size={18} color="var(--accent)" />
            </div>
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)", marginBottom: "8px" }}>
              {title}
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.82rem", lineHeight: 1.6 }}>{desc}</p>
          </div>
        ))}
      </div>
    </section>

    <footer style={{ borderTop: "1px solid var(--border)", textAlign: "center", padding: "20px", color: "var(--text-muted)", fontSize: "0.72rem", fontFamily: "var(--font-body)" }}>
      © 2026 SkillSync · AI Career Intelligence
    </footer>
  </div>
);

export default Landing;
