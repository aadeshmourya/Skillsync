import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const { sendOtp } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await sendOtp(email.trim().toLowerCase());
      // Pass email to verify page via location state
      navigate("/verify", { state: { email: email.trim().toLowerCase() } });
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to send OTP. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{ background: "var(--bg)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}
    >
      <div className="card fade-up" style={{ width: "100%", maxWidth: 420, padding: "48px 40px" }}>

        {/* Brand */}
        <div style={{ marginBottom: "36px" }}>
          <Link to="/" style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", letterSpacing: "-0.03em", color: "var(--text-primary)" }}>
            Skill<span style={{ color: "var(--accent)" }}>Sync</span>
          </Link>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: 700, color: "var(--text-primary)", marginTop: "24px", marginBottom: "8px", letterSpacing: "-0.03em" }}>
            Sign in
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", lineHeight: 1.5 }}>
            Enter your email and we'll send a one-time code.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div>
            <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem", fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: "8px" }}>
              Email address
            </label>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                background: "var(--bg-elevated)",
                border: `1px solid ${error ? "var(--status-rejected)" : "var(--border)"}`,
                borderRadius: "var(--radius)",
                padding: "12px 16px",
                transition: "border-color 0.15s",
              }}
            >
              <Mail size={16} color="var(--text-muted)" />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-body)",
                  fontSize: "0.9rem",
                  width: "100%",
                }}
              />
            </div>
          </div>

          {error && (
            <p style={{ color: "var(--status-rejected)", fontSize: "0.8rem", fontFamily: "var(--font-body)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex items-center justify-center gap-2 py-3"
            style={{ opacity: loading ? 0.6 : 1, cursor: loading ? "not-allowed" : "pointer", fontFamily: "var(--font-display)", fontSize: "0.85rem" }}
          >
            {loading ? "Sending…" : <>Send OTP <ArrowRight size={15} /></>}
          </button>
        </form>

      </div>
    </div>
  );
};

export default Login;
