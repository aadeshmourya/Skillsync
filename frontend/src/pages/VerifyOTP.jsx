import { useState, useRef } from "react";
import { useNavigate, useLocation, Link, Navigate } from "react-router-dom";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const VerifyOTP = () => {
  const { confirmOtp, sendOtp } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  const email = state?.email || "";
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);
  const inputs = useRef([]);

  // Redirect back if no email passed — use <Navigate> not navigate() during render
  if (!email) {
    return <Navigate to="/login" replace />;
  }

  const handleChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...digits];
    next[i] = val;
    setDigits(next);
    if (val && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(""));
      inputs.current[5]?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otp = digits.join("");
    if (otp.length < 6) return;
    setError("");
    setLoading(true);
    try {
      await confirmOtp(email, otp);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid or expired OTP.");
      setDigits(["", "", "", "", "", ""]);
      inputs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError("");
    try {
      await sendOtp(email);
      setResent(true);
      setTimeout(() => setResent(false), 4000);
    } catch {
      setError("Failed to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      style={{ background: "var(--bg)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}
    >
      <div className="card fade-up" style={{ width: "100%", maxWidth: 420, padding: "48px 40px" }}>

        <div
          style={{
            width: 48,
            height: 48,
            background: "var(--accent-dim)",
            border: "1px solid var(--accent-glow)",
            borderRadius: "12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "24px",
          }}
        >
          <ShieldCheck size={22} color="var(--accent)" />
        </div>

        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "8px", letterSpacing: "-0.03em" }}>
          Check your email
        </h2>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", lineHeight: 1.6, marginBottom: "32px" }}>
          We sent a 6-digit code to<br />
          <strong style={{ color: "var(--text-primary)" }}>{email}</strong>
        </p>

        <form onSubmit={handleSubmit}>
          {/* OTP digit inputs */}
          <div
            style={{ display: "flex", gap: "10px", marginBottom: "24px" }}
            onPaste={handlePaste}
          >
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => (inputs.current[i] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                autoFocus={i === 0}
                style={{
                  width: "48px",
                  height: "56px",
                  textAlign: "center",
                  fontSize: "1.4rem",
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  background: "var(--bg-elevated)",
                  border: `1.5px solid ${d ? "var(--accent)" : "var(--border)"}`,
                  borderRadius: "var(--radius)",
                  color: "var(--text-primary)",
                  outline: "none",
                  transition: "border-color 0.15s",
                  boxShadow: d ? "0 0 8px var(--accent-dim)" : "none",
                }}
              />
            ))}
          </div>

          {error && (
            <p style={{ color: "var(--status-rejected)", fontSize: "0.8rem", marginBottom: "16px" }}>
              {error}
            </p>
          )}
          {resent && (
            <p style={{ color: "var(--status-offer)", fontSize: "0.8rem", marginBottom: "16px" }}>
              ✓ New code sent!
            </p>
          )}

          <button
            type="submit"
            disabled={loading || digits.join("").length < 6}
            className="btn-primary flex items-center justify-center gap-2 py-3 w-full"
            style={{ opacity: loading || digits.join("").length < 6 ? 0.5 : 1, cursor: loading ? "not-allowed" : "pointer", fontFamily: "var(--font-display)", fontSize: "0.85rem", marginBottom: "16px" }}
          >
            {loading ? "Verifying…" : <>Verify & Sign in <ArrowRight size={15} /></>}
          </button>
        </form>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button
            onClick={handleResend}
            disabled={resending}
            style={{ color: "var(--text-muted)", fontSize: "0.78rem", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-body)" }}
          >
            {resending ? "Resending…" : "Resend code"}
          </button>
          <Link
            to="/login"
            style={{ color: "var(--accent)", fontSize: "0.78rem", fontFamily: "var(--font-body)" }}
          >
            Wrong email?
          </Link>
        </div>

      </div>
    </div>
  );
};

export default VerifyOTP;