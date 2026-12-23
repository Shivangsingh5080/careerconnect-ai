import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import StatusPill from "../../components/StatusPill";
import { api } from "../../api";
import { useAuth } from "../../context/auth-context";
import { formatDate, statusLabel } from "../../utils/format";

const PIPELINE = ["applied", "under_review", "shortlisted", "interview", "hired", "rejected"];

export default function RecruiterOverview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/recruiter/overview")
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const header = (
    <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} subtitle="Here is where your hiring stands.">
      <Link to="/recruiter/jobs/new" className="btn btn-primary">
        Post a job
      </Link>
    </PageHeader>
  );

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

  const jobs = data.jobs || {};
  const applicants = data.applicants || {};
  const byStatus = applicants.byStatus || {};
  const recent = data.recent || [];
  const topJobs = data.topJobs || [];

  const tiles = [
    { label: "Open jobs", value: jobs.open ?? 0, to: "/recruiter/jobs" },
    { label: "New applicants", value: applicants.new ?? 0, to: "/recruiter/applicants" },
    { label: "All applicants", value: applicants.total ?? 0, to: "/recruiter/applicants" },
    { label: "Shortlisted", value: byStatus.shortlisted ?? 0, to: "/recruiter/applicants" },
  ];

  return (
    <>
      {header}

      {data.company && !data.company.complete && (
        <div className="alert alert-warn" role="status">
          Add your location and a short description so students know who {data.company.name} is.{" "}
          <Link to="/recruiter/company">Complete company profile</Link>
        </div>
      )}

      <div className="stat-strip">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to} className="stat">
            <div className="stat-value">{t.value}</div>
            <div className="stat-label">{t.label}</div>
          </Link>
        ))}
      </div>

      {jobs.total === 0 ? (
        <section className="panel">
          <div className="empty">
            <h3>You have not posted a job yet</h3>
            <p>Post your first opening. Students whose skills match will see it in their recommendations.</p>
            <Link to="/recruiter/jobs/new" className="btn btn-primary">
              Post a job
            </Link>
          </div>
        </section>
      ) : (
        <div className="grid-2">
          <section className="panel" aria-labelledby="pipe-title">
            <h2 className="panel-title" id="pipe-title">
              Applicants by stage
            </h2>
            <ul className="bars">
              {PIPELINE.map((s) => {
                const n = byStatus[s] ?? 0;
                const pct = applicants.total ? Math.round((n / applicants.total) * 100) : 0;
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

          <section className="panel" aria-labelledby="top-title">
            <h2 className="panel-title" id="top-title">
              Jobs with the most applicants
            </h2>
            {topJobs.length === 0 ? (
              <p className="muted">No one has applied yet. Applicants will show up here.</p>
            ) : (
              <ul className="rows">
                {topJobs.map((j) => (
                  <li key={j._id} className="row">
                    <Link to={`/recruiter/applicants?job=${j._id}`} className="row-title">
                      {j.title}
                    </Link>
                    <span className="muted">
                      {j.count} {j.count === 1 ? "applicant" : "applicants"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <section className="panel" aria-labelledby="recent-title">
        <h2 className="panel-title" id="recent-title">
          Recent applicants
        </h2>
        {recent.length === 0 ? (
          <p className="muted">Nothing yet. New applications appear here as soon as students apply.</p>
        ) : (
          <ul className="rows">
            {recent.map((a) => (
              <li key={a._id} className="row">
                <div>
                  <Link to={`/recruiter/applicants/${a._id}`} className="row-title">
                    {a.studentName}
                  </Link>
                  <div className="row-sub">{a.jobTitle}</div>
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