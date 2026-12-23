import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api";
import PageHeader from "../../components/PageHeader";
import StatusPill from "../../components/StatusPill";
import { formatDate, statusLabel } from "../../utils/format";

const STAGES = ["applied", "under_review", "shortlisted", "interview", "hired", "rejected"];

const matchClass = (score) => (score >= 70 ? "" : score >= 40 ? " match-mid" : " match-low");

export default function Applicants() {
  const [params, setParams] = useSearchParams();
  const job = params.get("job") || "";
  const status = STAGES.includes(params.get("status")) ? params.get("status") : "";
  const sort = params.get("sort") === "match" ? "match" : "newest";
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);

  const [jobs, setJobs] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // The filters live in the address bar, so links such as /recruiter/applicants?job=123 work
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  useEffect(() => {
    let alive = true;
    api
      .get("/recruiter/jobs")
      .then((d) => alive && setJobs(d.jobs || []))
      .catch(() => {}); // the list still works without the job filter
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const qs = new URLSearchParams({ sort, page: String(page) });
    if (job) qs.set("job", job);
    if (status) qs.set("status", status);
    api
      .get(`/recruiter/applications?${qs}`)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError("");
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [job, status, sort, page]);

  const header = <PageHeader title="Applicants" subtitle="Everyone who applied to your jobs. Open a name to read the full profile." />;

  if (error && !data) {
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

  const counts = data.counts || {};
  const allCount = STAGES.reduce((sum, s) => sum + (counts[s] || 0), 0);
  const rows = data.applications || [];

  return (
    <>
      {header}

      <div className="filters">
        <div className="field">
          <label htmlFor="jobFilter">Job</label>
          <select id="jobFilter" className="input" value={job} onChange={(e) => update({ job: e.target.value })}>
            <option value="">All my jobs</option>
            {jobs.map((j) => (
              <option key={j._id} value={j._id}>
                {j.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sortBy">Sort by</label>
          <select id="sortBy" className="input" value={sort} onChange={(e) => update({ sort: e.target.value === "match" ? "match" : "" })}>
            <option value="newest">Newest first</option>
            <option value="match">Best match first</option>
          </select>
        </div>
      </div>

      <div className="tabs" role="group" aria-label="Filter by status">
        <button type="button" className={`tab${status === "" ? " on" : ""}`} aria-pressed={status === ""} onClick={() => update({ status: "" })}>
          All <span className="tab-count">{allCount}</span>
        </button>
        {STAGES.map((s) => (
          <button key={s} type="button" className={`tab${status === s ? " on" : ""}`} aria-pressed={status === s} onClick={() => update({ status: s })}>
            {statusLabel(s)} <span className="tab-count">{counts[s] || 0}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {rows.length === 0 ? (
        <section className="panel">
          <div className="empty">
            <h3>{allCount === 0 ? "No applicants yet" : "No applicants here"}</h3>
            <p>{allCount === 0 ? "When students apply to your jobs, they show up here." : "Try another stage, or choose All."}</p>
          </div>
        </section>
      ) : (
        <ul className={`applicant-list${loading ? " is-loading" : ""}`} aria-busy={loading}>
          {rows.map((a) => {
            const name = a.student ? a.student.name : "Former student";
            return (
              <li key={a._id} className="applicant">
                <div className="applicant-main">
                  <Link to={`/recruiter/applicants/${a._id}`} className="applicant-name">
                    {name}
                  </Link>
                  <div className="row-sub">{(a.student && (a.student.headline || a.student.email)) || ""}</div>
                  <div className="job-facts">
                    {a.job && <span className="fact">{a.job.title}</span>}
                    {a.student && a.student.location && <span className="fact">{a.student.location}</span>}
                    <span className="fact">Applied {formatDate(a.createdAt)}</span>
                  </div>
                  {a.matchedSkills.length > 0 && (
                    <ul className="chips tight" aria-label="Matching skills">
                      {a.matchedSkills.slice(0, 5).map((s) => (
                        <li key={s} className="chip chip-skill">
                          {s}
                        </li>
                      ))}
                      {a.matchedSkills.length > 5 && <li className="chip chip-more">+{a.matchedSkills.length - 5} more</li>}
                    </ul>
                  )}
                </div>
                <div className="applicant-side">
                  <span className={`match${matchClass(a.matchScore)}`}>
                    <strong>{a.matchScore}%</strong> match
                  </span>
                  <StatusPill status={a.status} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data.pages > 1 && (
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