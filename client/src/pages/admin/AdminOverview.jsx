import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import { api } from "../../api";
import { useAuth } from "../../context/auth-context";
import { formatDate, statusLabel } from "../../utils/format";

const STAGES = ["applied", "under_review", "shortlisted", "interview", "hired", "rejected"];

export default function AdminOverview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/overview")
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const header = <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} subtitle="A look at everything on CareerConnect AI." />;

  if (error) {
    return (
      <>
        {header}
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </>
    );
  }
  if (!data) {
    return (
      <>
        {header}
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  const users = data.users || {};
  const week = data.newThisWeek || {};
  const jobs = data.jobs || {};
  const apps = data.applications || {};
  const byStatus = apps.byStatus || {};
  const newPeople = (week.student || 0) + (week.recruiter || 0);

  const tiles = [
    { label: "Students", value: users.student ?? 0, to: "/admin/users?role=student" },
    { label: "Recruiters", value: users.recruiter ?? 0, to: "/admin/users?role=recruiter" },
    { label: "Open jobs", value: jobs.open ?? 0, to: "/admin/jobs?state=open" },
    { label: "Applications", value: apps.total ?? 0, to: "/admin/jobs" },
  ];

  return (
    <>
      {header}

      <div className="stat-strip">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to} className="stat">
            <div className="stat-value">{t.value}</div>
            <div className="stat-label">{t.label}</div>
          </Link>
        ))}
      </div>

      <p className="muted admin-note">
        {newPeople === 0 ? "No new sign-ups in the last 7 days." : `${newPeople} new ${newPeople === 1 ? "sign-up" : "sign-ups"} in the last 7 days.`}
        {users.deactivated > 0 && (
          <>
            {" "}
            <Link to="/admin/users?status=inactive">{users.deactivated} deactivated {users.deactivated === 1 ? "account" : "accounts"}</Link>.
          </>
        )}
      </p>

      <div className="grid-2">
        <section className="panel" aria-labelledby="stage-title">
          <h2 className="panel-title" id="stage-title">
            Applications by stage
          </h2>
          <ul className="bars">
            {STAGES.map((s) => {
              const n = byStatus[s] ?? 0;
              const pct = apps.total ? Math.round((n / apps.total) * 100) : 0;
              return (
                <li key={s}>
                  <div className="bar-label">
                    <span>{statusLabel(s)}</span>
                    <span className="muted">{n}</span>
                  </div>
                  <div className="bar">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel" aria-labelledby="jobs-title">
          <h2 className="panel-title" id="jobs-title">
            Jobs
          </h2>
          <dl className="kv admin-kv">
            <dt>Open</dt>
            <dd>{jobs.open ?? 0}</dd>
            <dt>Closed</dt>
            <dd>{jobs.closed ?? 0}</dd>
            <dt>Expired</dt>
            <dd>{jobs.expired ?? 0}</dd>
            <dt>Total</dt>
            <dd>{jobs.total ?? 0}</dd>
          </dl>
        </section>
      </div>

      <div className="grid-2">
        <section className="panel" aria-labelledby="ru-title">
          <h2 className="panel-title" id="ru-title">
            Newest accounts
          </h2>
          {(data.recentUsers || []).length === 0 ? (
            <p className="muted">No accounts yet.</p>
          ) : (
            <ul className="rows">
              {data.recentUsers.map((u) => (
                <li key={u._id} className="row">
                  <div>
                    <Link to={`/admin/users/${u._id}`} className="row-title">
                      {u.name}
                    </Link>
                    <div className="row-sub">{u.email}</div>
                  </div>
                  <div className="row-end">
                    <span className="row-date">{formatDate(u.createdAt)}</span>
                    <span className={`pill pill-${u.role}`}>{u.role}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="rj-title">
          <h2 className="panel-title" id="rj-title">
            Newest jobs
          </h2>
          {(data.recentJobs || []).length === 0 ? (
            <p className="muted">No jobs yet.</p>
          ) : (
            <ul className="rows">
              {data.recentJobs.map((j) => (
                <li key={j._id} className="row">
                  <div>
                    <Link to={`/admin/jobs?search=${encodeURIComponent(j.title)}`} className="row-title">
                      {j.title}
                    </Link>
                    <div className="row-sub">{j.company}</div>
                  </div>
                  <span className="row-date">{formatDate(j.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}