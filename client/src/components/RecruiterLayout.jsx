import DashboardLayout from "./DashboardLayout";

const RECRUITER_NAV = [
  { to: "/recruiter", label: "Overview", icon: "overview", end: true },
  { to: "/recruiter/company", label: "Company", icon: "company" },
  { to: "/recruiter/jobs/new", label: "Post a Job", icon: "plus" },
  { to: "/recruiter/jobs", label: "My Jobs", icon: "applications", end: true },
  { to: "/recruiter/applicants", label: "Applicants", icon: "users" },
  { to: "/recruiter/settings", label: "Settings", icon: "settings" },
];

// Same frame as the student dashboard, with the recruiter menu
export default function RecruiterLayout() {
  return <DashboardLayout nav={RECRUITER_NAV} />;
}