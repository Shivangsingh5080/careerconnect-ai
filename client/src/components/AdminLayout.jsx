import DashboardLayout from "./DashboardLayout";

const ADMIN_NAV = [
  { to: "/admin", label: "Overview", icon: "overview", end: true },
  { to: "/admin/users", label: "Users", icon: "users" },
  { to: "/admin/jobs", label: "Jobs", icon: "applications" },
  { to: "/admin/settings", label: "Settings", icon: "settings" },
];

// Same frame as the other dashboards, with the admin menu
export default function AdminLayout() {
  return <DashboardLayout nav={ADMIN_NAV} />;
}