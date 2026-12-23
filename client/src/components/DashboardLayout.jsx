import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import Brand from "./Brand";
import Icon from "./Icon";
import { useAuth } from "../context/auth-context";

export const STUDENT_NAV = [
  { to: "/dashboard", label: "Overview", icon: "overview", end: true },
  { to: "/dashboard/profile", label: "My Profile", icon: "profile" },
  { to: "/dashboard/jobs", label: "Find Jobs", icon: "search" },
  { to: "/dashboard/recommended", label: "Recommended Jobs", icon: "recommended" },
  { to: "/dashboard/saved", label: "Saved Jobs", icon: "saved" },
  { to: "/dashboard/applications", label: "My Applications", icon: "applications" },
  { to: "/dashboard/resume-analyzer", label: "Resume Analyzer", icon: "analyzer" },
  { to: "/dashboard/settings", label: "Settings", icon: "settings" },
];

export default function DashboardLayout({ nav = STUDENT_NAV }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  return (
    <div className="app">
      <header className="mobile-bar">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu">
          <Icon name="menu" size={22} />
        </button>
        <Brand size={28} />
      </header>

      <aside className={`sidebar${open ? " open" : ""}`}>
        <Brand />

        <nav className="nav" aria-label="Main">
        {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="me">
          <div className="avatar" aria-hidden="true">
            {initials}
          </div>
          <div className="me-text">
            <div className="me-name">{user.name}</div>
            <div className="me-email">{user.email}</div>
          </div>
          <button className="icon-btn icon-btn-dark" onClick={logout} aria-label="Sign out" title="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}