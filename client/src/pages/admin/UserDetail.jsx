import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import FlashMessage from "../../components/FlashMessage";
import PageHeader from "../../components/PageHeader";
import Section from "../../components/Section";
import StatusPill from "../../components/StatusPill";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import { formatDate, statusLabel } from "../../utils/format";

const safeUrl = (url) => (/^https?:\/\//i.test(url || "") ? url : "");

export default function UserDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [flash, setFlash] = useFlash();

  const load = useCallback(
    () =>
      api
        .get(`/admin/users/${id}`)
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((e) => setError(e.message)),
    [id]
  );

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const run = async (call, done) => {
    setBusy(true);
    setFlash("error", "");
    try {
      await call();
      setConfirming(false);
      setFlash("success", done);
      await load();
    } catch (err) {
      setFlash("error", err.message);
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  const back = (
    <p className="back-link">
      <Link to="/admin/users">← All users</Link>
    </p>
  );

  if (error && !data) {
    return (
      <>
        {back}
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </>
    );
  }
  if (!data) {
    return (
      <>
        {back}
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  const u = data.user;
  const isAdmin = u.role === "admin";
  const company = data.company;
  const site = company && safeUrl(company.website);

  return (
    <>
      {back}
      <PageHeader title={u.name} subtitle={u.email}>
        <div className="pill-row">
          {!u.isActive && <span className="pill pill-inactive">Deactivated</span>}
          <span className={`pill pill-${u.role}`}>{u.role}</span>
        </div>
      </PageHeader>

      <FlashMessage flash={flash} />

      <div className="stack">
        <Section id="account" title="Account">
          <dl className="kv admin-kv">
            <dt>Joined</dt>
            <dd>{formatDate(u.createdAt)}</dd>
            <dt>Status</dt>
            <dd>{u.isActive ? "Active" : "Deactivated"}</dd>
          </dl>
        </Section>

        {data.applications && (
          <Section id="activity" title="Applications">
            {data.applications.total === 0 ? (
              <p className="muted">This student has not applied to any job.</p>
            ) : (
              <ul className="rows">
                {Object.entries(data.applications.byStatus)
                  .filter(([, n]) => n > 0)
                  .map(([s, n]) => (
                    <li key={s} className="row">
                      <StatusPill status={s} />
                      <span className="muted">
                        {n} {statusLabel(s).toLowerCase()}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </Section>
        )}

        {u.role === "recruiter" && (
          <Section id="company" title="Company">
            {!company ? (
              <p className="muted">This recruiter has not set up a company profile yet.</p>
            ) : (
              <>
                <dl className="kv admin-kv">
                  <dt>Name</dt>
                  <dd>{company.name}</dd>
                  {company.industry && (
                    <>
                      <dt>Industry</dt>
                      <dd>{company.industry}</dd>
                    </>
                  )}
                  {company.location && (
                    <>
                      <dt>Location</dt>
                      <dd>{company.location}</dd>
                    </>
                  )}
                  {site && (
                    <>
                      <dt>Website</dt>
                      <dd>
                        <a href={site} target="_blank" rel="noopener noreferrer">
                          {company.website}
                        </a>
                      </dd>
                    </>
                  )}
                  <dt>Jobs</dt>
                  <dd>
                    {data.jobs.total} posted, {data.jobs.open} open
                    {data.jobs.total > 0 && (
                      <>
                        {" "}
                        · <Link to={`/admin/jobs?recruiter=${u._id}`}>See jobs</Link>
                      </>
                    )}
                  </dd>
                  <dt>Applicants</dt>
                  <dd>{data.applicants}</dd>
                  <dt>Verified</dt>
                  <dd>{company.verified ? "Yes" : "Not yet"}</dd>
                </dl>
                <button
                  className="btn btn-quiet"
                  disabled={busy}
                  onClick={() => run(() => api.put(`/admin/users/${u._id}/verified`, { verified: !company.verified }), company.verified ? "Verification removed." : `${company.name} is now verified.`)}
                >
                  {company.verified ? "Remove verification" : "Verify company"}
                </button>
              </>
            )}
          </Section>
        )}

        {!isAdmin && (
          <Section id="access" title={u.isActive ? "Deactivate account" : "Activate account"} danger={u.isActive}>
            <p className="muted">
              {u.isActive
                ? `${u.name} will not be able to sign in.${u.role === "recruiter" ? " Their open jobs will be closed." : ""}`
                : `${u.name} will be able to sign in again.${u.role === "recruiter" ? " Closed jobs stay closed until the recruiter reopens them." : ""}`}
            </p>
            {!u.isActive && (
              <button className="btn btn-primary" disabled={busy} onClick={() => run(() => api.put(`/admin/users/${u._id}/status`, { isActive: true }), "Account activated.")}>
                Activate account
              </button>
            )}
            {u.isActive && !confirming && (
              <button className="btn btn-quiet" onClick={() => setConfirming(true)}>
                Deactivate account
              </button>
            )}
            {u.isActive && confirming && (
              <div className="confirm-row">
                <span>Deactivate {u.name}?</span>
                <button className="btn btn-danger btn-small" disabled={busy} onClick={() => run(() => api.put(`/admin/users/${u._id}/status`, { isActive: false }), "Account deactivated.")}>
                  Yes, deactivate
                </button>
                <button className="btn btn-quiet btn-small" onClick={() => setConfirming(false)}>
                  Keep active
                </button>
              </div>
            )}
          </Section>
        )}
      </div>
    </>
  );
}