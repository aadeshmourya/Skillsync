import { LogOut, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";

const PAGE_TITLES = {
  "/dashboard":               "Overview",
  "/dashboard/resumes":       "Resume Manager",
  "/dashboard/analyzer":      "ATS Analyzer",
  "/dashboard/applications":  "Applications",
  "/dashboard/notifications": "Notifications",
};

const Topbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const title = PAGE_TITLES[pathname] ?? "SkillSync";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header
      style={{
        background: "var(--bg-card)",
        borderBottom: "1px solid var(--border)",
        fontFamily: "var(--font-display)",
      }}
      className="px-8 py-4 flex justify-between items-center"
    >
      <h1 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
        {title}
      </h1>

      <div className="flex items-center gap-5">
        <div
          className="flex items-center gap-2"
          style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}
        >
          <span
            style={{
              background: "var(--accent-dim)",
              border: "1px solid var(--accent-glow)",
              borderRadius: "50%",
              width: 30,
              height: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <User size={14} color="var(--accent)" />
          </span>
          <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{user?.email}</span>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 btn-ghost px-3 py-1.5 text-sm"
          style={{ fontFamily: "var(--font-body)", fontSize: "0.78rem" }}
        >
          <LogOut size={14} />
          Logout
        </button>
      </div>
    </header>
  );
};

export default Topbar;
