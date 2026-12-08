import { useState, useEffect, useCallback } from "react";
import {
  Zap,
  AlertCircle,
  Sparkles,
  ClipboardPaste,
  ListFilter,
  ExternalLink,
  CheckCircle2,
  BookmarkPlus,
  RefreshCw,
} from "lucide-react";
import { fetchAllJobs } from "../services/jobService";
import {
  getAtsScore,
  getRecommendedJobs,
  scoreCustomJob,
} from "../services/resumeService";
import { addApplication, getApplications } from "../services/trackerService";
import { addNotification } from "../utils/notifications";
import Loader from "../components/Loader";

const CATEGORIES = ["All", "Python", "Frontend", "Backend", "Fullstack", "QA", "DevOps"];

const getScoreColor = (score) => {
  if (score >= 70) return "var(--status-offer)";
  if (score >= 45) return "var(--accent)";
  return "var(--status-rejected)";
};

const SkillChips = ({ matched = [], missing = [] }) => {
  if (!matched.length && !missing.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-4">
      {matched.map((skill) => (
        <span
          key={`m-${skill}`}
          style={{
            background: "var(--status-offer)22",
            border: "1px solid var(--status-offer)44",
            color: "var(--status-offer)",
            fontSize: "0.72rem",
            padding: "2px 10px",
            borderRadius: "999px",
            fontWeight: 600,
          }}
        >
          ✓ {skill}
        </span>
      ))}
      {missing.map((skill) => (
        <span
          key={`x-${skill}`}
          style={{
            background: "var(--status-rejected)18",
            border: "1px solid var(--status-rejected)44",
            color: "var(--status-rejected)",
            fontSize: "0.72rem",
            padding: "2px 10px",
            borderRadius: "999px",
            fontWeight: 600,
          }}
        >
          + {skill}
        </span>
      ))}
    </div>
  );
};

const Analyzer = () => {
  const [mode, setMode] = useState("recommended"); // "recommended" | "custom" | "browse"

  // Shared state
  const [trackedIds, setTrackedIds] = useState(new Set());
  const [trackingId, setTrackingId] = useState("");
  const [error, setError] = useState("");

  // Recommended matches state
  const [recCategory, setRecCategory] = useState("All");
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(true);

  // Browse state
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [browseSearch, setBrowseSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  // Custom JD paste state
  const [customTitle, setCustomTitle] = useState("");
  const [customCompany, setCustomCompany] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customResult, setCustomResult] = useState(null);
  const [analyzingCustom, setAnalyzingCustom] = useState(false);

  const loadRecommendations = useCallback(async (category = "All") => {
    setLoadingRecs(true);
    setError("");
    try {
      const res = await getRecommendedJobs({ category, limit: 12 });
      setRecommendations(res.data || []);
    } catch (err) {
      setRecommendations([]);
      setError(
        err.response?.data?.detail ||
          "Could not generate recommendations. Please upload an active resume first."
      );
    } finally {
      setLoadingRecs(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const [jobsRes, appsRes] = await Promise.all([
          fetchAllJobs(),
          getApplications().catch(() => ({ data: [] })),
        ]);
        setJobs(jobsRes.data || []);
        setTrackedIds(new Set((appsRes.data || []).map((a) => a.job_id)));
      } catch {
        setError("Failed to load job listings.");
      } finally {
        setLoadingJobs(false);
      }
    };
    init();
    loadRecommendations("All");
  }, [loadRecommendations]);

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleCategoryChange = (cat) => {
    setFilter(cat);
    setSelectedJobId("");
    setResult(null);
    setError("");
  };

  const handleRecCategoryChange = (cat) => {
    setRecCategory(cat);
    loadRecommendations(cat);
  };

  const filteredJobs = jobs.filter((job) => {
    const searchText = `${job.title} ${job.company || ""} ${job.description || ""}`.toLowerCase();
    const matchesCat = filter === "All" || searchText.includes(filter.toLowerCase());
    const matchesQuery =
      !browseSearch.trim() || searchText.includes(browseSearch.trim().toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleAnalyze = async () => {
    if (!selectedJobId) return;
    setError("");
    setResult(null);
    setAnalyzing(true);
    try {
      const res = await getAtsScore(selectedJobId);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Analysis failed. Please upload your resume first.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeCustom = async (e) => {
    e.preventDefault();
    if (customDescription.trim().length < 20) {
      setError("Please paste at least 20 characters of the job description.");
      return;
    }
    setError("");
    setCustomResult(null);
    setAnalyzingCustom(true);
    try {
      const res = await scoreCustomJob({
        jobTitle: customTitle,
        company: customCompany,
        jobUrl: customUrl,
        jobDescription: customDescription,
        saveToJobs: false,
      });
      setCustomResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Analysis failed. Please upload your resume first.");
    } finally {
      setAnalyzingCustom(false);
    }
  };

  const handleTrackJob = async (jobId, jobTitle, isCustom = false) => {
    setError("");
    setTrackingId(jobId || "custom");
    try {
      let targetJobId = jobId;
      if (isCustom && !targetJobId) {
        const saved = await scoreCustomJob({
          jobTitle: customTitle,
          company: customCompany,
          jobUrl: customUrl,
          jobDescription: customDescription,
          saveToJobs: true,
        });
        targetJobId = saved.data.job_id;
        setCustomResult((prev) => (prev ? { ...prev, job_id: targetJobId } : prev));
        // Refresh jobs list so Dashboard/Browse see the newly saved external job
        fetchAllJobs().then((r) => setJobs(r.data || [])).catch(() => {});
      }

      await addApplication(targetJobId, "Applied");
      addNotification(`Application tracked: ${jobTitle}`, "success");
      setTrackedIds((prev) => new Set(prev).add(targetJobId));
    } catch (err) {
      if (err.response?.status === 409 && jobId) {
        setTrackedIds((prev) => new Set(prev).add(jobId));
      } else {
        setError(err.response?.data?.detail || "Failed to track application.");
      }
    } finally {
      setTrackingId("");
    }
  };

  const renderResultCard = (resData, isCustom = false) => {
    const isTracked = resData.job_id && trackedIds.has(resData.job_id);
    const isTracking = trackingId === (resData.job_id || (isCustom ? "custom" : ""));
    return (
      <div className="card-elevated p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
          <div>
            <h3 className="text-xl font-bold">
              {resData.job_title} • {resData.company}
            </h3>
            {resData.location && (
              <p className="text-sm text-muted mt-1">{resData.location}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {resData.url && (
              <a
                href={resData.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost px-4 py-2 text-sm flex items-center gap-2"
              >
                Apply / View <ExternalLink size={14} />
              </a>
            )}
            <button
              onClick={() => handleTrackJob(resData.job_id, resData.job_title, isCustom)}
              disabled={isTracked || isTracking}
              className={isTracked ? "btn-ghost px-4 py-2 text-sm flex items-center gap-2" : "btn-primary px-4 py-2 text-sm flex items-center gap-2"}
            >
              {isTracked ? (
                <>
                  <CheckCircle2 size={15} /> Tracked
                </>
              ) : (
                <>
                  <BookmarkPlus size={15} /> {isTracking ? "Tracking..." : "Track Application"}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-8 mt-6">
          <div className="text-center min-w-[110px]">
            <div
              className="text-6xl font-black"
              style={{ color: getScoreColor(resData.ats_score) }}
            >
              {resData.ats_score}
            </div>
            <p className="text-sm text-muted">Match Score</p>
          </div>
          <div className="flex-1 min-w-[240px]">
            <p className="text-lg leading-relaxed">{resData.feedback}</p>
            <SkillChips matched={resData.matched_skills} missing={resData.missing_skills} />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 fade-up">
      {/* Mode Switcher */}
      <div className="card p-3 flex flex-wrap gap-2">
        <button
          onClick={() => handleModeSwitch("recommended")}
          className={`px-4 py-2 text-sm flex items-center gap-2 ${
            mode === "recommended" ? "btn-primary" : "btn-ghost"
          }`}
        >
          <Sparkles size={15} /> Best Matches (Auto-Ranked)
        </button>
        <button
          onClick={() => handleModeSwitch("custom")}
          className={`px-4 py-2 text-sm flex items-center gap-2 ${
            mode === "custom" ? "btn-primary" : "btn-ghost"
          }`}
        >
          <ClipboardPaste size={15} /> Paste External Job
        </button>
        <button
          onClick={() => handleModeSwitch("browse")}
          className={`px-4 py-2 text-sm flex items-center gap-2 ${
            mode === "browse" ? "btn-primary" : "btn-ghost"
          }`}
        >
          <ListFilter size={15} /> Browse All Jobs
        </button>
      </div>

      {error && (
        <div className="card p-4 flex items-start gap-3 text-red-400 border-red-500">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* TAB 1: Auto-Ranked Recommendations */}
      {mode === "recommended" && (
        <div className="space-y-6">
          <div className="card p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => handleRecCategoryChange(cat)}
                  className={`px-4 py-1.5 text-sm transition-all ${
                    recCategory === cat ? "btn-primary" : "btn-ghost"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              onClick={() => loadRecommendations(recCategory)}
              disabled={loadingRecs}
              className="btn-ghost px-3 py-1.5 text-sm flex items-center gap-2"
            >
              <RefreshCw size={14} className={loadingRecs ? "animate-spin" : ""} />
              Re-rank
            </button>
          </div>

          {loadingRecs ? (
            <div className="card p-10 flex justify-center">
              <Loader text="Scoring jobs against your active resume..." />
            </div>
          ) : recommendations.length === 0 ? (
            <div className="card p-8 text-center text-muted">
              No matching jobs found for "{recCategory}". Try "All" or paste an external job description.
            </div>
          ) : (
            <div className="space-y-4">
              {recommendations.map((item, idx) => {
                const isTracked = trackedIds.has(item.job_id);
                const isTracking = trackingId === item.job_id;
                return (
                  <div key={item.job_id} className="card p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex-1 min-w-[260px]">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            style={{
                              background: "var(--accent-dim)",
                              color: "var(--accent)",
                              fontSize: "0.7rem",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            #{idx + 1}
                          </span>
                          <span className="text-xs text-muted">
                            {item.company} • {item.location} • {item.source}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold">{item.job_title}</h3>
                        <p className="text-sm text-muted mt-2 leading-relaxed">{item.feedback}</p>
                        <SkillChips matched={item.matched_skills} missing={item.missing_skills} />
                      </div>

                      <div className="flex flex-col items-end gap-3 min-w-[160px]">
                        <div className="text-right">
                          <div
                            className="text-3xl font-black"
                            style={{ color: getScoreColor(item.ats_score) }}
                          >
                            {item.ats_score}%
                          </div>
                          <span className="text-xs text-muted">ATS Match</span>
                        </div>

                        <div className="flex flex-wrap gap-2 justify-end">
                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-ghost px-3 py-1.5 text-xs flex items-center gap-1"
                            >
                              Apply <ExternalLink size={12} />
                            </a>
                          )}
                          <button
                            onClick={() => handleTrackJob(item.job_id, item.job_title)}
                            disabled={isTracked || isTracking}
                            className={
                              isTracked
                                ? "btn-ghost px-3 py-1.5 text-xs flex items-center gap-1"
                                : "btn-primary px-3 py-1.5 text-xs flex items-center gap-1"
                            }
                          >
                            {isTracked ? (
                              <>
                                <CheckCircle2 size={13} /> Tracked
                              </>
                            ) : (
                              <>
                                <BookmarkPlus size={13} /> {isTracking ? "..." : "Track"}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Paste Any External Job Description */}
      {mode === "custom" && (
        <div className="space-y-6">
          <form onSubmit={handleAnalyzeCustom} className="card p-6 space-y-4">
            <div>
              <p className="font-bold">Analyze Any External Job Posting</p>
              <p className="text-sm text-muted mt-1">
                Paste a job description from LinkedIn, Naukri, Indeed, or any company career page.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Job Title (e.g. Backend Engineer)"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="input-field px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Company (e.g. Stripe)"
                value={customCompany}
                onChange={(e) => setCustomCompany(e.target.value)}
                className="input-field px-3.5 py-2.5 text-sm"
              />
              <input
                type="url"
                placeholder="Job Link / URL (optional)"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="input-field px-3.5 py-2.5 text-sm"
              />
            </div>

            <textarea
              rows={7}
              required
              placeholder="Paste the full job description or requirements here..."
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              className="input-field w-full px-3.5 py-2.5 text-sm leading-relaxed"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={analyzingCustom || customDescription.trim().length < 20}
                className="btn-primary px-6 py-3 flex items-center gap-2"
              >
                {analyzingCustom ? <Loader size={16} /> : <Zap size={16} />}
                {analyzingCustom ? "Analyzing..." : "Run ATS Analysis"}
              </button>
            </div>
          </form>

          {customResult && renderResultCard(customResult, true)}
        </div>
      )}

      {/* TAB 3: Browse All Scraped Jobs */}
      {mode === "browse" && (
        <div className="space-y-6">
          <div className="card p-4 space-y-3">
            <p className="font-semibold">Filter Jobs by Category</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-5 py-2 text-sm transition-all ${
                    filter === cat ? "btn-primary" : "btn-ghost"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="font-bold">Select a Job to Analyze</p>
              <div className="w-full md:w-72">
                <input
                  type="text"
                  placeholder="Search title or company..."
                  value={browseSearch}
                  onChange={(e) => {
                    setBrowseSearch(e.target.value);
                    setSelectedJobId("");
                    setResult(null);
                  }}
                  className="input-field px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            {loadingJobs ? (
              <Loader text="Loading jobs..." />
            ) : (
              <div className="flex gap-4 items-end flex-wrap">
                <select
                  value={selectedJobId}
                  onChange={(e) => {
                    setSelectedJobId(e.target.value);
                    setResult(null);
                  }}
                  className="input-field flex-1 min-w-[280px] px-3.5 py-2.5 text-sm"
                >
                  <option value="">
                    {filteredJobs.length > 0
                      ? `— Choose a job listing (${filteredJobs.length}) —`
                      : `— No jobs match "${filter}" —`}
                  </option>
                  {filteredJobs.map((job) => (
                    <option key={job.job_id} value={job.job_id}>
                      {job.title} • {job.company}
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleAnalyze}
                  disabled={!selectedJobId || analyzing}
                  className="btn-primary px-6 py-3 flex items-center gap-2"
                >
                  {analyzing ? <Loader size={16} /> : <Zap size={16} />}
                  {analyzing ? "Analyzing..." : "Run ATS Analysis"}
                </button>
              </div>
            )}
          </div>

          {result && renderResultCard(result, false)}
        </div>
      )}
    </div>
  );
};

export default Analyzer;