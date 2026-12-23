import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import FlashMessage from "../../components/FlashMessage";
import Icon from "../../components/Icon";
import PageHeader from "../../components/PageHeader";
import useFlash from "../../hooks/useFlash";
import { daysLeft, formatDate, formatSalary, modeLabel, typeLabel } from "../../utils/format";

const TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "closed", label: "Closed" },
  { key: "expired", label: "Expired" },
];
const STATE_LABEL = { open: "Open", closed: "Closed", expired: "Deadline passed" };

const deadlineText = (job) => {
  if (job.state === "closed") return "Closed by you";
  if (!job.deadline) return "No deadline";
  const d = daysLeft(job.deadline);
  if (job.state === "expired") return `Deadline passed on ${formatDate(job.deadline)}`;
  if (d <= 0) return "Closes today";
  return d === 1 ? "Closes tomorrow" : `Closes in ${d} days`;
};

export default function MyJobs() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [flash, setFlash] = useFlash();

  const load = useCallback(
    () =>
      api
        .get("/recruiter/jobs")
        .then(setData)
        .catch((e) => setError(e.message)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const act = async (job, run, done) => {
    setBusyId(job._id);
    setFlash("error", "");
    try {
      await run();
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

  const setOpen = (job, isActive) =>
    act(job, () => api.put(`/recruiter/jobs/${job._id}/status`, { isActive }), isActive ? `${job.title} is open again.` : `${job.title} is closed. Students no longer see it.`);
  const remove = (job) => act(job, () => api.del(`/recruiter/jobs/${job._id}`), `${job.title} was deleted.`);

  const header = (
    <PageHeader title="My Jobs" subtitle="Everything you have posted, and who has applied.">
      <Link to="/recruiter/jobs/new" className="btn btn-primary">
        <Icon name="plus" size={16} /> Post a job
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

  const summary = data.summary || {};
  const jobs = (data.jobs || []).filter((j) => tab === "all" || j.state === tab);

  if ((summary.all ?? 0) === 0) {
    return (
      <>
        {header}
        <section className="panel">
          <div className="empty">
            <h3>You have not posted a job yet</h3>
            <p>Your first job takes about two minutes to post.</p>
            <Link to="/recruiter/jobs/new" className="btn btn-primary">
              Post a job
            </Link>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {header}

      <div className="tabs" role="group" aria-label="Filter by state">
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`tab${tab === t.key ? " on" : ""}`} aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label} <span className="tab-count">{summary[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      <FlashMessage flash={flash} />

      {jobs.length === 0 ? (
        <section className="panel">
          <div className="empty">
            <h3>No {tab} jobs</h3>
            <p>Pick another tab to see your other jobs.</p>
          </div>
        </section>
      ) : (
        <ul className="job-list myjobs">
          {jobs.map((job) => {
            const pay = formatSalary(job);
            const hasApplicants = job.applicants > 0;
            return (
              <li key={job._id} className="job-card myjob">
                <div className="job-main">
                  <div className="job-top">
                    <h2 className="job-title">
                      <Link to={`/recruiter/jobs/${job._id}/edit`} className="plain-link">
                        {job.title}
                      </Link>
                    </h2>
                    <span className={`pill pill-${job.state}`}>{STATE_LABEL[job.state]}</span>
                  </div>
                  <div className="job-facts">
                    <span className="fact">{job.location}</span>
                    <span className="fact">{typeLabel(job.type)}</span>
                    <span className="fact">{modeLabel(job.workMode)}</span>
                    {pay && <span className="fact">{pay}</span>}
                    <span className={`fact${job.state === "open" && job.deadline && daysLeft(job.deadline) <= 3 ? " fact-urgent" : ""}`}>{deadlineText(job)}</span>
                  </div>
                  <div className="myjob-applicants">
                    {hasApplicants ? (
                      <Link to={`/recruiter/applicants?job=${job._id}`}>
                        {job.applicants} {job.applicants === 1 ? "applicant" : "applicants"}
                      </Link>
                    ) : (
                      <span className="muted">No applicants yet</span>
                    )}
                    {job.newApplicants > 0 && <span className="new-badge">{job.newApplicants} new</span>}
                  </div>
                </div>

                <div className="myjob-actions">
                  {confirmId === job._id ? (
                    <div className="confirm-row">
                      <span>Delete this job?</span>
                      <button className="btn btn-danger btn-small" disabled={busyId === job._id} onClick={() => remove(job)}>
                        Delete
                      </button>
                      <button className="btn btn-quiet btn-small" onClick={() => setConfirmId(null)}>
                        Keep
                      </button>
                    </div>
                  ) : (
                    <>
                      <Link to={`/recruiter/jobs/${job._id}/edit`} className="btn btn-quiet btn-small">
                        <Icon name="edit" size={16} /> Edit
                      </Link>
                      {job.state === "open" ? (
                        <button className="btn btn-quiet btn-small" disabled={busyId === job._id} onClick={() => setOpen(job, false)}>
                          Close
                        </button>
                      ) : (
                        <button className="btn btn-quiet btn-small" disabled={busyId === job._id} onClick={() => setOpen(job, true)}>
                          Reopen
                        </button>
                      )}
                      <button
                        className="btn btn-quiet btn-small"
                        onClick={() => setConfirmId(job._id)}
                        disabled={hasApplicants}
                        title={hasApplicants ? "Jobs with applicants cannot be deleted. Close it instead." : "Delete this job"}
                        aria-label={`Delete ${job.title}`}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}