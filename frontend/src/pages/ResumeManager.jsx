import { useState, useEffect } from "react";
import { Upload, FileText, CheckCircle } from "lucide-react";
import { uploadResume, getAllResumes, setActiveResume } from "../services/resumeService";
import { addNotification } from "../utils/notifications";
import Loader from "../components/Loader";

const ResumeManager = () => {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const loadResumes = async () => {
    try {
      const res = await getAllResumes();
      setResumes(res.data || []);
    } catch {
      setError("Could not load resumes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadResumes(); }, []);

  const handleFile = async (file) => {
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "docx"].includes(ext)) {
      setError("Only .pdf and .docx files are accepted.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      await uploadResume(file);
      addNotification(`Resume "${file.name}" uploaded and set as active.`, "success");
      await loadResumes(); // refresh list from backend
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSetActive = async (resumeId, filename) => {
    try {
      await setActiveResume(resumeId);
      addNotification(`"${filename}" set as active resume.`, "success");
      await loadResumes(); // refresh so is_active flags update
    } catch {
      setError("Failed to set active resume.");
    }
  };

  const activeResume = resumes.find((r) => r.is_active);

  return (
    <div className="space-y-6 fade-up">

      {/* Active Resume Banner */}
      {activeResume && (
        <div className="card p-6" style={{ borderColor: "var(--accent-glow)" }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.85rem", color: "var(--accent)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle size={16} /> Currently Active Resume
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div style={{ width: 42, height: 42, background: "var(--accent-dim)", border: "1px solid var(--accent-glow)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <FileText size={18} color="var(--accent)" />
            </div>
            <div>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)" }}>
                {activeResume.filename}
              </p>
              <p style={{ color: "var(--text-muted)", fontSize: "0.72rem", marginTop: "2px" }}>
                {activeResume.character_count?.toLocaleString()} characters extracted
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Upload Zone */}
      <div
        className="card"
        style={{
          padding: "48px 32px",
          border: `1.5px dashed ${dragging ? "var(--accent)" : "var(--border)"}`,
          background: dragging ? "var(--accent-dim)" : "var(--bg-card)",
          transition: "all 0.2s",
          textAlign: "center",
          cursor: "pointer",
        }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
        onClick={() => document.getElementById("resume-upload").click()}
      >
        <input
          id="resume-upload"
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
          <div style={{ width: 56, height: 56, background: "var(--accent-dim)", border: "1px solid var(--accent-glow)", borderRadius: "14px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {uploading ? <Loader size={22} /> : <Upload size={22} color="var(--accent)" />}
          </div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--text-primary)", fontSize: "0.95rem" }}>
            {uploading ? "Uploading and parsing…" : "Drop your resume here"}
          </p>
          <p style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>PDF or DOCX · Max 10MB</p>
          {!uploading && (
            <span className="btn-primary px-5 py-2 text-sm pointer-events-none">Browse file</span>
          )}
        </div>
      </div>

      {error && (
        <div className="card p-4" style={{ borderColor: "var(--status-rejected)", color: "var(--status-rejected)", fontSize: "0.82rem" }}>
          ⚠ {error}
        </div>
      )}

      {/* All Resumes List */}
      {!loading && resumes.length > 0 && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)" }}>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)" }}>
              All Uploaded Resumes
            </p>
          </div>
          {resumes.map((resume, i) => (
            <div
              key={resume.resume_id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                padding: "16px 24px",
                borderBottom: i < resumes.length - 1 ? "1px solid var(--border-subtle)" : "none",
                background: resume.is_active ? "var(--accent-dim)" : "transparent",
              }}
            >
              <div style={{ width: 36, height: 36, background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <FileText size={16} color={resume.is_active ? "var(--accent)" : "var(--text-muted)"} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "0.85rem", color: "var(--text-primary)" }}>
                  {resume.filename}
                  {resume.is_active && (
                    <span style={{ marginLeft: "8px", background: "var(--accent)", color: "var(--bg)", fontSize: "0.6rem", fontWeight: 700, padding: "2px 8px", borderRadius: "10px", verticalAlign: "middle" }}>
                      ACTIVE
                    </span>
                  )}
                </p>
                <p style={{ color: "var(--text-muted)", fontSize: "0.72rem", marginTop: "2px" }}>
                  {resume.character_count?.toLocaleString()} characters
                </p>
              </div>
              {!resume.is_active && (
                <button
                  onClick={() => handleSetActive(resume.resume_id, resume.filename)}
                  className="btn-ghost px-4 py-1.5"
                  style={{ fontSize: "0.75rem", fontFamily: "var(--font-display)" }}
                >
                  Set Active
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {loading && (
        <div style={{ display: "flex", justifyContent: "center", padding: "32px" }}>
          <Loader text="Loading resumes…" />
        </div>
      )}
    </div>
  );
};

export default ResumeManager;