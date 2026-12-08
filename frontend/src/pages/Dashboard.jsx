import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { FileText, CheckCircle } from "lucide-react";
import { getApplications } from "../services/trackerService";
import { fetchAllJobs } from "../services/jobService";
import { getCurrentResume } from "../services/resumeService"; // New service call
import StatCard from "../components/StatCard";
import Loader from "../components/Loader";

const STATUS_COLORS = {
  Applied: "var(--status-applied)",
  Interviewing: "var(--status-interview)",
  Offer: "var(--status-offer)",
  Rejected: "var(--status-rejected)",
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card" style={{ padding: "8px 14px", fontSize: "0.8rem" }}>
      <span style={{ color: "var(--text-primary)", fontFamily: "var(--font-display)", fontWeight: 600 }}>
        {payload[0].payload.name}: {payload[0].value}
      </span>
    </div>
  );
};

const Dashboard = () => {
  const [apps, setApps] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [currentResume, setCurrentResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [appsRes, jobsRes, resumeRes] = await Promise.all([
          getApplications(),
          fetchAllJobs(),
          getCurrentResume()
        ]);

        setApps(appsRes.data || []);
        setJobs(jobsRes.data || []);
        if (resumeRes.success && resumeRes.data) {
          setCurrentResume(resumeRes.data);
        }
      } catch {
        setError("Could not load dashboard data.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const jobTitle = (jobId) =>
    jobs.find((j) => j.job_id === jobId)?.title || jobId;

  const count = (s) => apps.filter((a) => a.status === s).length;

  const stats = [
    { label: "Total", value: apps.length, color: "var(--text-primary)" },
    { label: "Applied", value: count("Applied"), color: "var(--status-applied)" },
    { label: "Interviewing", value: count("Interviewing"), color: "var(--status-interview)" },
    { label: "Offers", value: count("Offer"), color: "var(--status-offer)" },
    { label: "Rejected", value: count("Rejected"), color: "var(--status-rejected)" },
  ];

  const chartData = stats.slice(1).map((s) => ({ name: s.label, value: s.value, color: s.color }));

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader text="Loading your dashboard…" />
    </div>
  );

  return (
    <div className="space-y-8">
      {error && (
        <div className="card p-4" style={{ borderColor: "var(--status-rejected)", color: "var(--status-rejected)" }}>
          {error}
        </div>
      )}

      {/* Current Active Resume */}
      {currentResume && (
        <div className="card p-6">
          <p className="font-semibold mb-4 flex items-center gap-2">
            <CheckCircle size={18} className="text-accent" /> 
            Currently Active Resume
          </p>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-accent-dim rounded-xl flex items-center justify-center">
              <FileText size={24} className="text-accent" />
            </div>
            <div>
              <p className="font-medium text-lg">{currentResume.filename}</p>
              <p className="text-sm text-muted">
                {currentResume.character_count?.toLocaleString()} characters extracted
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {stats.map((s, i) => (
          <StatCard key={s.label} label={s.label} value={s.value} color={s.color} delay={i * 0.05} />
        ))}
      </div>

      {/* Chart + Recent Applications */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Bar chart */}
        <div className="card fade-up-2 p-6">
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)", marginBottom: "24px" }}>
            Status Breakdown
          </p>
          {apps.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "32px 0" }}>
              No applications yet. Start tracking below.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={28}>
                <XAxis dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 11, fontFamily: "var(--font-body)" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--accent-dim)" }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent applications */}
        <div className="card fade-up-3 p-6">
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)", marginBottom: "20px" }}>
            Recent Applications
          </p>
          {apps.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "32px 0" }}>Nothing tracked yet.</p>
          ) : (
            <div className="space-y-3">
              {apps.slice(0, 5).map((app) => (
                <div
                  key={app._id}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "var(--bg-elevated)", borderRadius: "var(--radius)", border: "1px solid var(--border-subtle)" }}
                >
                  <div>
                    <p style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "0.82rem", color: "var(--text-primary)" }}>
                      {jobTitle(app.job_id)}
                    </p>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.72rem", marginTop: "2px" }}>
                      {app.notes || "No notes"}
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: "0.68rem",
                      fontFamily: "var(--font-display)",
                      fontWeight: 600,
                      padding: "3px 10px",
                      borderRadius: "20px",
                      background: STATUS_COLORS[app.status] + "22",
                      color: STATUS_COLORS[app.status],
                      border: `1px solid ${STATUS_COLORS[app.status]}44`,
                    }}
                  >
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;