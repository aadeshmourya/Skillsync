import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  BarChart3,
  Briefcase,
  Bell,
} from "lucide-react";
import { useEffect, useState } from "react";
import { getNotifications, NOTIFY_EVENT } from "../utils/notifications";

const NAV = [
  { to: "/dashboard",               end: true,  icon: LayoutDashboard, label: "Dashboard" },
  { to: "/dashboard/resumes",       end: false, icon: FileText,         label: "Resume Manager" },
  { to: "/dashboard/analyzer",      end: false, icon: BarChart3,        label: "Analyzer" },
  { to: "/dashboard/applications",  end: false, icon: Briefcase,        label: "Applications" },
  { to: "/dashboard/notifications", end: false, icon: Bell,             label: "Notifications" },
];

const Sidebar = () => {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const refresh = () =>
      setUnread(getNotifications().filter((n) => !n.read).length);
    refresh();
    window.addEventListener(NOTIFY_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(NOTIFY_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <aside
      style={{ background: "var(--bg-card)", borderRight: "1px solid var(--border)" }}
      className="w-64 min-h-screen flex flex-col justify-between p-6"
    >
      <div>
        {/* Brand */}
        <div className="mb-10">
          <span
            style={{ fontFamily: "var(--font-display)", color: "var(--accent)", fontSize: "1.35rem", fontWeight: 800, letterSpacing: "-0.03em" }}
          >
            Skill<span style={{ color: "var(--text-primary)" }}>Sync</span>
          </span>
          <p style={{ color: "var(--text-muted)", fontSize: "0.7rem", marginTop: "2px", fontFamily: "var(--font-body)" }}>
            AI Career Assistant
          </p>
        </div>

        <nav className="space-y-1">
          {NAV.map(({ to, end, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-150 group ${
                  isActive ? "active-nav" : "inactive-nav"
                }`
              }
              style={({ isActive }) => ({
                background: isActive ? "var(--accent-dim)" : "transparent",
                color: isActive ? "var(--accent)" : "var(--text-secondary)",
                border: isActive ? "1px solid var(--accent-glow)" : "1px solid transparent",
                fontFamily: "var(--font-display)",
                fontSize: "0.82rem",
                fontWeight: isActive ? 600 : 400,
              })}
            >
              <span className="flex items-center gap-3">
                <Icon size={16} />
                {label}
              </span>
              {label === "Notifications" && unread > 0 && (
                <span
                  style={{
                    background: "var(--accent)",
                    color: "var(--bg)",
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    minWidth: "18px",
                    height: "18px",
                    borderRadius: "9px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "0 4px",
                  }}
                >
                  {unread}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer */}
      <p style={{ color: "var(--text-muted)", fontSize: "0.65rem", fontFamily: "var(--font-body)" }}>
        SkillSync v1.0 · AI-powered
      </p>
    </aside>
  );
};

export default Sidebar;
