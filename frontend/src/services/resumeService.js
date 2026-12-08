import api from "../api/axios";

export const uploadResume = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/resume/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const getAllResumes = async () => {
  const { data } = await api.get("/resume/all");
  return data; // { success, data: [{ resume_id, filename, character_count, is_active }] }
};

export const getCurrentResume = async () => {
  const { data } = await api.get("/resume/current");
  return data;
};

export const setActiveResume = async (resumeId) => {
  const { data } = await api.patch(`/resume/set-active/${resumeId}`);
  return data;
};

export const getAtsScore = async (jobId) => {
  const { data } = await api.get(`/resume/score/${jobId}`);
  return data;
};

export const getRecommendedJobs = async ({ category = "All", limit = 12 } = {}) => {
  const params = { limit };
  if (category && category !== "All") params.category = category;
  const { data } = await api.get("/resume/recommendations", { params });
  return data;
};

export const scoreCustomJob = async ({
  jobTitle,
  company,
  jobUrl,
  jobDescription,
  saveToJobs = false,
}) => {
  const { data } = await api.post("/resume/score-custom", {
    job_title: jobTitle || "Custom Role",
    company: company || "External Posting",
    job_url: jobUrl || null,
    job_description: jobDescription,
    save_to_jobs: saveToJobs,
  });
  return data;
};