import { api } from "../api";

// Saves or un-saves a job. Resolves to the new saved state.
export async function toggleSave(job) {
  if (job.isSaved) {
    await api.del(`/student/saved/${job._id}`);
    return false;
  }
  await api.post(`/student/saved/${job._id}`);
  return true;
}