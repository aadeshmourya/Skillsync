import { useState, useEffect } from "react";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import {
  getApplications,
  addApplication,
  updateApplicationStatus,
  removeApplication,
} from "../services/trackerService";
import { fetchAllJobs } from "../services/jobService";
import { getAllResumes } from "../services/resumeService";
import { addNotification } from "../utils/notifications";
import Loader from "../components/Loader";

const STATUSES = ["Applied", "Interviewing", "Offer", "Rejected"];

const STATUS_STYLE = {
  Applied:      { bg: "var(--status-applied)22",   border: "var(--status-applied)44",   text: "var(--status-applied)" },
  Interviewing: { bg: "var(--status-interview)22", border: "var(--status-interview)44", text: "var(--status-interview)" },
  Offer:        { bg: "var(--status-offer)22",      border: "var(--status-offer)44",      text: "var(--status-offer)" },
  Rejected:     { bg: "var(--status-rejected)22",  border: "var(--status-rejected)44",  text: "var(--status-rejected)" },
};

const StatusBadge = ({ status }) => {
  const s = STATUS_STYLE[status] || STATUS_STYLE.Applied;
  return (
    <span style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text, fontSize: "0.68rem", fontFamily: "var(--font-display)", fontWeight: 600, padding: "3px 10px", borderRadius: "20px", whiteSpace: "nowrap" }}>
      {status}
    </span>
  );
};

const Applications = () => {
  const [apps, setApps] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [resumes, setResumes] = useState([]);   // ← all user resumes
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const [selectedJobId, setSelectedJobId] = useState("");
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [newStatus, setNewStatus] = useState("Applied");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  const load = async () => {
    setLoading(true);
    try {
      const [appsRes, jobsRes, resumesRes] = await Promise.all([
        getApplications(),
        fetchAllJobs(),
        getAllResumes(),
      ]);
      setApps(appsRes.data || []);
      setJobs(jobsRes.data || []);
      setResumes(resumesRes.data || []);

      // Pre-select the active resume in the dropdown
      const active = (resumesRes.data || []).find((r) => r.is_active);
      if (active) setSelectedResumeId(active.resume_id);
    } catch {
      setError("Failed to load data. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const jobTitle = (jobId) => jobs.find((j) => j.job_id === jobId)?.title || jobId;

  const handleAdd = async () => {
    if (!selectedJobId) return;
    setAdding(true);
    setError("");
    try {
      await addApplication(selectedJobId, newStatus, notes, selectedResumeId || null);
      addNotification(`Application tracked: ${jobTitle(selectedJobId)}`, "success");
      setSelectedJobId("");
      setNotes("");
      setNewStatus("Applied");
      await load();
    } catch (err) {
      const msg = err.response?.data?.detail || "Failed to add application.";
      setError(msg);
    } finally {
      setAdding(false);
    }
  };

  const handleStatusChange = async (appId, status) => {
    try {
      await updateApplicationStatus(appId, status);
      addNotification(`Status updated to ${status}`, "info");
      setApps((prev) => prev.map((a) => a._id === appId ? { ...a, status } : a));
    } catch {
      setError("Failed to update status.");
    }
  };

  const handleDelete = async (appId) => {
    try {
      await removeApplication(appId);
      addNotification("Application removed.", "info");
      setApps((prev) => prev.filter((a) => a._id !== appId));
    } catch {
      setError("Failed to remove application.");
    }
  };

  const filtered = apps.filter((app) => {
    const title = jobTitle(app.job_id).toLowerCase();
    const matchSearch = !search || title.includes(search.toLowerCase());
    const matchStatus = filterStatus === "All" || app.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 fade-up">

      {error && (
        <div className="card p-4" style={{ borderColor: "var(--status-rejected)", color: "var(--status-rejected)", fontSize: "0.82rem" }}>
          ⚠ {error}
        </div>
      )}

      {/* Add new application */}
      <div className="card p-6">
        <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)", marginBottom: "20px" }}>
          Track a New Application
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr auto", gap: "12px", alignItems: "end" }}>

          {/* Job selector */}
          <div>
            <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.7rem", fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: "6px" }}>Job</label>
            <select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="input-field" style={{ padding: "10px 14px", fontSize: "0.82rem" }}>
              <option value="">— Select job —</option>
              {jobs.map((j) => <option key={j.job_id} value={j.job_id}>{j.title} · {j.company}</option>)}
            </select>
          </div>

          {/* Resume selector — shows ALL user resumes */}
          <div>
            <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.7rem", fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: "6px" }}>Resume</label>
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="input-field"
              style={{ padding: "10px 14px", fontSize: "0.82rem" }}
            >
              <option value="">— Use active resume —</option>
              {resumes.length === 0 && (
                <option disabled>No resumes uploaded yet</option>
              )}
              {resumes.map((r) => (
                <option key={r.resume_id} value={r.resume_id}>
                  {r.filename}{r.is_active ? " ✓ Active" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div>
            <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.7rem", fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: "6px" }}>Status</label>
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input-field" style={{ padding: "10px 14px", fontSize: "0.82rem" }}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.7rem", fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: "6px" }}>Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note…"
              className="input-field"
              style={{ padding: "10px 14px", fontSize: "0.82rem" }}
            />
          </div>

          <button
            onClick={handleAdd}
            disabled={!selectedJobId || adding}
            className="btn-primary flex items-center gap-2 px-5 py-2.5"
            style={{ fontSize: "0.82rem", fontFamily: "var(--font-display)", opacity: !selectedJobId || adding ? 0.5 : 1, cursor: !selectedJobId || adding ? "not-allowed" : "pointer", whiteSpace: "nowrap" }}
          >
            {adding ? <Loader size={14} /> : <Plus size={14} />}
            Add
          </button>
        </div>

        {resumes.length === 0 && (
          <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "12px" }}>
            ⚠ No resumes found. Upload one in Resume Manager first.
          </p>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <input
          type="text"
          placeholder="Search by job title…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field"
          style={{ padding: "10px 14px", fontSize: "0.82rem", flex: 1, minWidth: "200px" }}
        />
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field" style={{ padding: "10px 14px", fontSize: "0.82rem", width: "160px" }}>
          <option>All</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={load} className="btn-ghost p-2.5" title="Refresh" style={{ borderRadius: "var(--radius)" }}>
          <RefreshCw size={15} />
        </button>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "48px", display: "flex", justifyContent: "center" }}>
            <Loader text="Loading applications…" />
          </div>
        ) : filtered.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "48px" }}>
            {apps.length === 0 ? "No applications tracked yet." : "No results match your filters."}
          </p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["Job Title", "Company", "Resume Used", "Status", "Notes", "Action"].map((h) => (
                  <th key={h} style={{ padding: "14px 20px", textAlign: "left", color: "var(--text-muted)", fontSize: "0.7rem", fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((app) => {
                const job = jobs.find((j) => j.job_id === app.job_id);
                return (
                  <tr
                    key={app._id}
                    style={{ borderBottom: "1px solid var(--border-subtle)" }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-elevated)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                  >
                    <td style={{ padding: "14px 20px", color: "var(--text-primary)", fontSize: "0.82rem", fontFamily: "var(--font-display)", fontWeight: 600 }}>
                      {job?.title || app.job_id}
                    </td>
                    <td style={{ padding: "14px 20px", color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                      {job?.company || "—"}
                    </td>
                    <td style={{ padding: "14px 20px", color: "var(--text-muted)", fontSize: "0.75rem" }}>
                      {app.resume_filename || "—"}
                    </td>
                    <td style={{ padding: "14px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <StatusBadge status={app.status} />
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app._id, e.target.value)}
                          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-secondary)", borderRadius: "6px", padding: "3px 8px", fontSize: "0.72rem", outline: "none", cursor: "pointer" }}
                        >
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </div>
                    </td>
                    <td style={{ padding: "14px 20px", color: "var(--text-muted)", fontSize: "0.78rem" }}>
                      {app.notes || "—"}
                    </td>
                    <td style={{ padding: "14px 20px" }}>
                      <button
                        onClick={() => handleDelete(app._id)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", transition: "color 0.15s" }}
                        onMouseEnter={(e) => e.currentTarget.style.color = "var(--status-rejected)"}
                        onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-muted)"}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Applications;