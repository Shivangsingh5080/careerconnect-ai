import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import ApplicationDetail from "../components/applications/ApplicationDetail";
import PageHeader from "../components/PageHeader";
import StatusPill from "../components/StatusPill";
import { formatDate, formatSalary, modeLabel, statusLabel, typeLabel } from "../utils/format";

const STATUSES = ["applied", "under_review", "shortlisted", "interview", "hired", "rejected"];

export default function MyApplications() {
  const [status, setStatus] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    return api
      .get(`/student/applications${status ? `?status=${status}` : ""}`)
      .then((d) => {
        setData(d);
        setError("");
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const closeDetail = useCallback(() => setOpen(null), []);
  const afterWithdraw = () => {
    setOpen(null);
    load();
  };

  const counts = (data && data.counts) || {};
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  const header = <PageHeader title="My Applications" subtitle="Follow every application from applied to hired." />;

  if (!data && !error) {
    return (
      <>
        {header}
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  return (
    <>
      {header}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="tabs" role="group" aria-label="Filter by status">
            <button type="button" className={`tab${status === "" ? " on" : ""}`} aria-pressed={status === ""} onClick={() => setStatus("")}>
              All <span className="tab-count">{all}</span>
            </button>
            {STATUSES.map((s) => (
              <button key={s} type="button" className={`tab${status === s ? " on" : ""}`} aria-pressed={status === s} onClick={() => setStatus(s)}>
                {statusLabel(s)} <span className="tab-count">{counts[s] || 0}</span>
              </button>
            ))}
          </div>

          {data.applications.length === 0 ? (
            <div className="panel">
              <div className="empty">
                {all === 0 ? (
                  <>
                    <h3>You have not applied to anything yet</h3>
                    <p>Find a job or internship you like and apply. Your applications show up here.</p>
                    <Link className="btn btn-primary" to="/dashboard/jobs">
                      Find jobs
                    </Link>
                  </>
                ) : (
                  <>
                    <h3>No applications with this status</h3>
                    <p>Pick another tab to see your other applications.</p>
                    <button className="btn btn-quiet" onClick={() => setStatus("")}>
                      Show all applications
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className={`job-list${loading ? " is-loading" : ""}`} aria-busy={loading}>
              {data.applications.map((a) => {
                const job = a.job;
                const salary = job ? formatSalary(job) : "";
                return (
                  <article key={a._id} className="job-card">
                    <div className="job-main">
                      <h2 className="job-title">
                        <button type="button" className="link-btn" onClick={() => setOpen(a)}>
                          {job ? job.title : "This job is no longer available"}
                        </button>
                      </h2>
                      {job && (
                        <div className="job-company">
                          {job.company} · {job.location}
                        </div>
                      )}
                      <div className="job-facts">
                        {job && <span className="fact">{typeLabel(job.type)}</span>}
                        {job && <span className="fact">{modeLabel(job.workMode)}</span>}
                        {salary && <span className="fact">{salary}</span>}
                        <span className="fact">Applied {formatDate(a.createdAt)}</span>
                      </div>
                    </div>
                    <div className="job-side">
                      <StatusPill status={a.status} />
                      <button type="button" className="btn btn-quiet btn-small" onClick={() => setOpen(a)}>
                        View progress
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {open && <ApplicationDetail summary={open} onClose={closeDetail} onWithdrawn={afterWithdraw} />}
    </>
  );
}