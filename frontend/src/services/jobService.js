import api from "../api/axios";

export const fetchJobs = async ({ skip = 0, limit = 20 } = {}) => {
  const { data } = await api.get("/jobs/", { params: { skip, limit } });
  return data; // { success, data: [...], meta: { total, skip, limit } }
};

/**
 * Fetches every job by auto-paginating until we have them all.
 * Use this in Analyzer and Applications dropdowns so users see
 * every scraped listing, not just the first 20.
 */
export const fetchAllJobs = async (pageSize = 100) => {
  let skip = 0;
  let allJobs = [];
  let total = null;

  while (true) {
    const res = await fetchJobs({ skip, limit: pageSize });
    const page = res.data ?? [];
    allJobs = [...allJobs, ...page];

    if (total === null) {
      total = res.meta?.total ?? page.length;
    }

    if (page.length < pageSize || allJobs.length >= total) break;
    skip += pageSize;
  }

  // Returns same shape as fetchJobs so existing consumers don't break
  return {
    success: true,
    message: `Returned ${allJobs.length} job(s).`,
    data: allJobs,
    meta: { total: allJobs.length, skip: 0, limit: allJobs.length },
  };
};