const Loader = ({ size = 20, text = "" }) => (
  <div className="flex items-center gap-3">
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--accent)"
      strokeWidth="2.5"
      strokeLinecap="round"
      style={{ animation: "spin 0.8s linear infinite" }}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
    {text && (
      <span style={{ color: "var(--text-secondary)", fontSize: "0.85rem", fontFamily: "var(--font-body)" }}>
        {text}
      </span>
    )}
  </div>
);

export default Loader;
