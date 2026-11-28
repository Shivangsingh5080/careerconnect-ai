const STATUS_LABELS = {
    applied: "Applied",
    under_review: "Under review",
    shortlisted: "Shortlisted",
    interview: "Interview",
    rejected: "Not selected",
    hired: "Hired",
  };
  
  export const statusLabel = (status) => STATUS_LABELS[status] || status;
  export const formatBytes = (n) => {
    if (!n) return "";
    return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
  };
  export const formatDate = (value) =>
    value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  
  // 8000-15000 per month -> "₹8k–15k / month", 500000-800000 per year -> "₹5–8 LPA"
  export const formatSalary = (job) => {
    const { salaryMin, salaryMax, salaryPeriod } = job;
    if (!salaryMin && !salaryMax) return "";
  
    if (salaryPeriod === "year") {
      const lakh = (n) => +(n / 100000).toFixed(1);
      return `₹${lakh(salaryMin)}–${lakh(salaryMax)} LPA`;
    }
    const k = (n) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : n);
    return `₹${k(salaryMin)}–${k(salaryMax)} / month`;
  };
  const TYPE_LABELS = { internship: "Internship", "full-time": "Full-time", "part-time": "Part-time" };
const MODE_LABELS = { onsite: "On-site", remote: "Remote", hybrid: "Hybrid" };
export const typeLabel = (t) => TYPE_LABELS[t] || t;
export const modeLabel = (m) => MODE_LABELS[m] || m;

// Whole days from today until the deadline (negative once it has passed), or null if there is none
export const daysLeft = (deadline) => {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
};
export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "";