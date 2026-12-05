import api from "../api/axios.js";

const getAllJobs = async (
  keyword = "",
  location = "",
  jobType = "",
  experienceLevel = "",
  options = {},
) => {
  const params = {};

  if (keyword) params.keyword = keyword;
  if (location) params.location = location;
  if (jobType) params.jobType = jobType;
  if (experienceLevel) params.experienceLevel = experienceLevel;
  if (options.page) params.page = options.page;
  if (options.limit) params.limit = options.limit;

  const response = await api.get("/jobs", {
    params,
    signal: options.signal,
  });

  return response.data;
};

const getJobById = async (id, options = {}) => {
  const response = await api.get(`/jobs/${id}`, {
    signal: options.signal,
  });
  return response.data;
};

const getMyJobs = async () => {

    const response = await api.get("/jobs/my-jobs");

    return response.data;

};

const createJob = async (jobData) => {

    const response = await api.post(
        "/jobs/create",
        jobData
    );

    return response.data;

};

const deleteJob = async (id) => {

    const response = await api.delete(`/jobs/${id}`);

    return response.data;

};

const updateJob = async (id, jobData) => {

    const response = await api.put(
        `/jobs/${id}`,
        jobData
    );

    return response.data;

};

export { getAllJobs, getJobById, getMyJobs, createJob, deleteJob, updateJob };
