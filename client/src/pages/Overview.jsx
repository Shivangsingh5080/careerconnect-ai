import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import StatusPill from "../components/StatusPill";
import { api } from "../api";
import { useAuth } from "../context/auth-context";
import { formatDate } from "../utils/format";

export default function Overview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/student/overview")
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const firstName = user.name.split(" ")[0];
  const header = <PageHeader title={`Hello, ${firstName}`} subtitle="Here is where your search stands." />;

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

   // Defaults keep the page working even if the backend leaves a field out
  const stats = data.stats || {};
  const profileCompletion = data.profileCompletion ?? 0;
  const recentApplications = data.recentApplications || [];
   const steps = [
    { done: data.skillsCount > 0, title: "Add your skills", to: "#skills", hint: "Skills decide which jobs we recommend." },
    { done: data.educationCount > 0, title: "Add your education", to: "#education", hint: "Recruiters look at your degree and college." },
    { done: data.resumeUploaded, title: "Upload your resume", to: "#resume", hint: "You need a resume to apply for jobs." },
  ];
  const left = steps.filter((s) => !s.done).length;
  const filled = Math.floor(profileCompletion / 10);

  const tiles = [
    { label: "Applications", value: stats.applications ?? 0, to: "/dashboard/applications" },
    { label: "Recommended jobs", value: stats.recommendedJobs ?? 0, to: "/dashboard/recommended" },
    { label: "Saved jobs", value: stats.savedJobs ?? 0, to: "/dashboard/saved" },
    { label: "Shortlisted", value: stats.shortlisted ?? 0, to: "/dashboard/applications" },
  ];

  return (
    <>
      {header}

      <div className="grid-2">
        <section className="panel" aria-labelledby="strength-title">
          <h2 className="panel-title" id="strength-title">
            Profile strength
          </h2>
          <div className="strength-num">
            {profileCompletion}
            <small>%</small>
          </div>
          <div className={`segments${profileCompletion === 100 ? " full" : ""}`} aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className={i < filled ? "on" : ""} />
            ))}
          </div>
          <p className="muted">
            {left === 0
              ? "Your profile is complete. You are ready to apply."
              : `${left} ${left === 1 ? "step" : "steps"} left to finish your profile.`}
          </p>
        </section>

        <section className="panel" aria-labelledby="steps-title">
          <h2 className="panel-title" id="steps-title">
            Finish setting up
          </h2>
          <ul className="checklist">
            {steps.map((s) => (
              <li key={s.title}>
                <span className={`tick${s.done ? " done" : ""}`}>{s.done && <Icon name="check" size={14} />}</span>
                <div className="check-text">
                  <strong>{s.title}</strong>
                  <span>{s.hint}</span>
                </div>
                {!s.done && (
                 <Link className="check-action" to={`/dashboard/profile${s.to}`}>
                 Add
               </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="stat-strip">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to} className="stat">
            <div className="stat-value">{t.value}</div>
            <div className="stat-label">{t.label}</div>
          </Link>
        ))}
      </div>

      <section className="panel" aria-labelledby="recent-title">
        <h2 className="panel-title" id="recent-title">
          Recent applications
        </h2>
        {recentApplications.length === 0 ? (
          <div className="empty">
            <h3>No applications yet</h3>
            <p>Find an opening that fits your skills and apply in a few clicks.</p>
            <Link to="/dashboard/jobs" className="btn btn-primary">
              Find jobs
            </Link>
          </div>
        ) : (
          <ul className="rows">
            {recentApplications.map((a) => (
              <li key={a._id} className="row">
                <div>
                  <div className="row-title">{a.job ? a.job.title : "This job is no longer available"}</div>
                  {a.job && (
                    <div className="row-sub">
                      {a.job.company} · {a.job.location}
                    </div>
                  )}
                </div>
                <div className="row-end">
                  <span className="row-date">{formatDate(a.createdAt)}</span>
                  <StatusPill status={a.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}