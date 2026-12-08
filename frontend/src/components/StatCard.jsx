const StatCard = ({ label, value, color = "var(--accent)", delay = 0 }) => (
  <div
    className="card fade-up p-5"
    style={{ animationDelay: `${delay}s` }}
  >
    <p style={{ color: "var(--text-muted)", fontSize: "0.72rem", fontFamily: "var(--font-display)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "8px" }}>
      {label}
    </p>
    <p style={{ color, fontSize: "2rem", fontFamily: "var(--font-display)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>
      {value}
    </p>
  </div>
);

export default StatCard;
