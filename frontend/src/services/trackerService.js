import api from "../api/axios";

export const addApplication = async (jobId, status = "Applied", notes = "", resumeId = null) => {
  const payload = { 
    job_id: jobId, 
    status, 
    notes 
  };
  
  if (resumeId) {
    payload.resume_id = resumeId;
  }

  const { data } = await api.post("/tracker/add", payload);
  return data;
};

export const getApplications = async () => {
  const { data } = await api.get("/tracker/applications");
  return data;
};

export const updateApplicationStatus = async (applicationId, status) => {
  const { data } = await api.patch(`/tracker/update/${applicationId}`, { status });
  return data;
};

export const removeApplication = async (applicationId) => {
  const { data } = await api.delete(`/tracker/remove/${applicationId}`);
  return data;
};