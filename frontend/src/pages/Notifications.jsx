import { useState, useEffect } from "react";
import { Bell, Check, Trash2 } from "lucide-react";
import {
  getNotifications,
  markRead,
  markAllRead,
  clearNotifications,
} from "../utils/notifications";
import { timeAgo } from "../utils/formatDate";

const TYPE_STYLE = {
  success: { color: "var(--status-offer)",    bg: "var(--status-offer)22",    border: "var(--status-offer)44" },
  warning: { color: "var(--accent)",           bg: "var(--accent-dim)",         border: "var(--accent-glow)" },
  error:   { color: "var(--status-rejected)", bg: "var(--status-rejected)22", border: "var(--status-rejected)44" },
  info:    { color: "var(--status-applied)",  bg: "var(--status-applied)22",  border: "var(--status-applied)44" },
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);

  const refresh = () => setNotifications(getNotifications());

  useEffect(() => {
    markAllRead();
    refresh();
  }, []);

  const handleMarkRead = (id) => {
    markRead(id);
    refresh();
  };

  const handleClearAll = () => {
    clearNotifications();
    refresh();
  };

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 fade-up">

      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)" }}>
            All Notifications
            {unread > 0 && (
              <span
                style={{
                  marginLeft: "10px",
                  background: "var(--accent)",
                  color: "var(--bg)",
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: "12px",
                  verticalAlign: "middle",
                }}
              >
                {unread} unread
              </span>
            )}
          </p>
          <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", marginTop: "4px" }}>
            Activity from your resume uploads, applications, and status changes.
          </p>
        </div>

        {notifications.length > 0 && (
          <button
            onClick={handleClearAll}
            className="btn-ghost flex items-center gap-2 px-4 py-2"
            style={{ fontSize: "0.78rem", fontFamily: "var(--font-body)" }}
          >
            <Trash2 size={13} />
            Clear all
          </button>
        )}
      </div>

      {/* Notification list */}
      <div className="card" style={{ overflow: "hidden" }}>
        {notifications.length === 0 ? (
          <div style={{ padding: "64px 32px", textAlign: "center" }}>
            <Bell size={32} color="var(--text-muted)" style={{ margin: "0 auto 16px" }} />
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
              No notifications yet. Activity will appear here.
            </p>
          </div>
        ) : (
          <div>
            {notifications.map((n, i) => {
              const s = TYPE_STYLE[n.type] || TYPE_STYLE.info;
              return (
                <div
                  key={n.id}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "16px",
                    padding: "16px 24px",
                    borderBottom: i < notifications.length - 1 ? "1px solid var(--border-subtle)" : "none",
                    background: n.read ? "transparent" : "var(--bg-elevated)",
                    transition: "background 0.15s",
                  }}
                >
                  {/* Left: dot + message */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "14px", flex: 1 }}>
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: n.read ? "var(--border)" : s.color,
                        flexShrink: 0,
                        marginTop: "6px",
                        boxShadow: n.read ? "none" : `0 0 6px ${s.color}88`,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          fontFamily: "var(--font-body)",
                          fontSize: "0.85rem",
                          color: n.read ? "var(--text-secondary)" : "var(--text-primary)",
                          lineHeight: 1.5,
                          marginBottom: "4px",
                        }}
                      >
                        {n.message}
                      </p>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span
                          style={{
                            background: s.bg,
                            border: `1px solid ${s.border}`,
                            color: s.color,
                            fontSize: "0.62rem",
                            fontFamily: "var(--font-display)",
                            fontWeight: 600,
                            padding: "1px 8px",
                            borderRadius: "20px",
                            textTransform: "uppercase",
                            letterSpacing: "0.05em",
                          }}
                        >
                          {n.type}
                        </span>
                        <span style={{ color: "var(--text-muted)", fontSize: "0.72rem" }}>
                          {timeAgo(n.date)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: mark read */}
                  {!n.read && (
                    <button
                      onClick={() => handleMarkRead(n.id)}
                      title="Mark as read"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--text-muted)",
                        flexShrink: 0,
                        padding: "2px",
                        transition: "color 0.15s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
                    >
                      <Check size={15} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
