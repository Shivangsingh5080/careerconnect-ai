import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FlashMessage from "../../components/FlashMessage";
import PageHeader from "../../components/PageHeader";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import { formatDate, modeLabel, typeLabel } from "../../utils/format";

const TABS = [
  { key: "", label: "All", count: "all" },
  { key: "open", label: "Open", count: "open" },
  { key: "closed", label: "Closed", count: "closed" },
  { key: "expired", label: "Expired", count: "expired" },
];
const STATE_LABEL = { open: "Open", closed: "Closed", expired: "Deadline passed" };

export default function AdminJobs() {
  const [params, setParams] = useSearchParams();
  const state = ["open", "closed", "expired"].includes(params.get("state")) ? params.get("state") : "";
  const search = params.get("search") || "";
  const recruiter = params.get("recruiter") || "";
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);

  const [text, setText] = useState(search);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [flash, setFlash] = useFlash();

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  useEffect(() => setText(search), [search]);

  const load = useCallback(() => {
    const qs = new URLSearchParams({ page: String(page) });
    if (state) qs.set("state", state);
    if (search) qs.set("search", search);
    if (recruiter) qs.set("recruiter", recruiter);
    return api
      .get(`/admin/jobs?${qs}`)
      .then((d) => {
        setData(d);
        setError("");
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [state, search, recruiter, page]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const act = async (job, call, done) => {
    setBusyId(job._id);
    setFlash("error", "");
    try {
      await call();
      setConfirmId(null);
      setFlash("success", done);
      await load();
    } catch (err) {
      setFlash("error", err.message);
      setConfirmId(null);
    } finally {
      setBusyId(null);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    update({ search: text.trim() });
  };

  const header = <PageHeader title="Jobs" subtitle="Every job on the platform. Close or remove anything that should not be listed." />;

  const summary = (data && data.summary) || {};

  return (
    <>
      {header}

      <form className="filters" onSubmit={submit} role="search">
        <div className="field grow">
          <label htmlFor="jobSearch">Search</label>
          <input id="jobSearch" className="input" type="search" placeholder="Title, company or location" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} />
        </div>
        <div className="field filter-go">
          <button className="btn btn-primary">Search</button>
        </div>
      </form>

      {recruiter && (
        <div className="alert alert-info" role="status">
          Showing jobs from one recruiter.{" "}
          <button type="button" className="link-btn" onClick={() => update({ recruiter: "" })}>
            Show all jobs
          </button>
        </div>
      )}

      <div className="tabs" role="group" aria-label="Filter by state">
        {TABS.map((t) => (
          <button key={t.label} type="button" className={`tab${state === t.key ? " on" : ""}`} aria-pressed={state === t.key} onClick={() => update({ state: t.key })}>
            {t.label} {data && <span className="tab-count">{summary[t.count] ?? 0}</span>}
          </button>
        ))}
      </div>

      <FlashMessage flash={flash} />

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {!data && !error && <div className="skeleton" aria-busy="true" />}

      {data &&
        (data.jobs.length === 0 ? (
          <section className="panel">
            <div className="empty">
              <h3>No jobs match</h3>
              <p>Try a different search or another tab.</p>
            </div>
          </section>
        ) : (
          <ul className={`job-list myjobs${loading ? " is-loading" : ""}`} aria-busy={loading}>
            {data.jobs.map((job) => (
              <li key={job._id} className="job-card myjob">
                <div className="job-main">
                  <div className="job-top">
                    <h2 className="job-title">{job.title}</h2>
                    <span className={`pill pill-${job.state}`}>{STATE_LABEL[job.state]}</span>
                    {job.sample && <span className="pill pill-closed">Sample listing</span>}
                  </div>
                  <div className="job-facts">
                    <span className="fact">{job.company}</span>
                    {job.location && <span className="fact">{job.location}</span>}
                    {job.type && <span className="fact">{typeLabel(job.type)}</span>}
                    {job.workMode && <span className="fact">{modeLabel(job.workMode)}</span>}
                    <span className="fact">{job.deadline ? `Deadline ${formatDate(job.deadline)}` : "No deadline"}</span>
                    <span className="fact">Posted {formatDate(job.createdAt)}</span>
                  </div>
                  <div className="myjob-applicants">
                    <span>
                      {job.applicants} {job.applicants === 1 ? "applicant" : "applicants"}
                    </span>
                    {job.postedBy && (
                      <span className="muted">
                        {" · Recruiter: "}
                        <Link to={`/admin/users/${job.postedBy._id}`}>{job.postedBy.name}</Link>
                        {!job.postedBy.isActive && " (deactivated)"}
                      </span>
                    )}
                  </div>
                </div>

                <div className="myjob-actions">
                  {confirmId === job._id ? (
                    <div className="confirm-row">
                      <span>Delete this job?</span>
                      <button
                        className="btn btn-danger btn-small"
                        disabled={busyId === job._id}
                        onClick={() => act(job, () => api.del(`/admin/jobs/${job._id}`), `${job.title} was deleted.`)}
                      >
                        Delete
                      </button>
                      <button className="btn btn-quiet btn-small" onClick={() => setConfirmId(null)}>
                        Keep
                      </button>
                    </div>
                  ) : (
                    <>
                      {job.state === "open" ? (
                        <button
                          className="btn btn-quiet btn-small"
                          disabled={busyId === job._id}
                          onClick={() => act(job, () => api.put(`/admin/jobs/${job._id}/status`, { isActive: false }), `${job.title} is closed.`)}
                        >
                          Close
                        </button>
                      ) : (
                        <button
                          className="btn btn-quiet btn-small"
                          disabled={busyId === job._id || job.state === "expired"}
                          title={job.state === "expired" ? "The recruiter has to set a new deadline first" : "Reopen this job"}
                          onClick={() => act(job, () => api.put(`/admin/jobs/${job._id}/status`, { isActive: true }), `${job.title} is open again.`)}
                        >
                          Reopen
                        </button>
                      )}
                      <button
                        className="btn btn-quiet btn-small"
                        disabled={job.applicants > 0}
                        title={job.applicants > 0 ? "Jobs with applicants cannot be deleted. Close it instead." : "Delete this job"}
                        onClick={() => setConfirmId(job._id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ))}

      {data && data.pages > 1 && (
        <div className="pager">
          <button className="btn btn-quiet btn-small" disabled={data.page <= 1} onClick={() => update({ page: String(data.page - 1) })}>
            Previous
          </button>
          <span>
            Page {data.page} of {data.pages}
          </span>
          <button className="btn btn-quiet btn-small" disabled={data.page >= data.pages} onClick={() => update({ page: String(data.page + 1) })}>
            Next
          </button>
        </div>
      )}
    </>
  );
}