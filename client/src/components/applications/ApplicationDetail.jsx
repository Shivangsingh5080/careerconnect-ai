import { useEffect, useState } from "react";
import { api } from "../../api";
import { formatDate, formatDateTime, formatSalary, modeLabel, statusLabel, typeLabel } from "../../utils/format";
import Modal from "../Modal";
import StatusPill from "../StatusPill";
import StatusTracker from "./StatusTracker";

// Full progress for one application, with the option to withdraw it before it is reviewed.
export default function ApplicationDetail({ summary, onClose, onWithdrawn }) {
  const [app, setApp] = useState(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get(`/student/applications/${summary._id}`)
      .then((d) => alive && setApp(d.application))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [summary._id]);

  const withdraw = async () => {
    setBusy(true);
    setError("");
    try {
      await api.del(`/student/applications/${summary._id}`);
      onWithdrawn();
    } catch (err) {
      setError(err.message);
      setConfirming(false);
      setBusy(false);
    }
  };

  const job = (app && app.job) || summary.job;
  const title = job ? job.title : "This job is no longer available";
  const status = app ? app.status : summary.status;
  const history = app ? [...(app.statusHistory || [])].reverse() : [];
  const salary = job ? formatSalary(job) : "";

  const footer =
    status === "applied" ? (
      <div className="modal-actions">
        {confirming ? (
          <div className="confirm-row">
            <span>Withdraw this application? You can apply again later.</span>
            <button className="btn btn-danger btn-small" onClick={withdraw} disabled={busy}>
              {busy ? "Withdrawing…" : "Yes, withdraw"}
            </button>
            <button className="btn btn-quiet btn-small" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </div>
        ) : (
          <>
            <button className="btn btn-quiet" onClick={() => setConfirming(true)}>
              Withdraw application
            </button>
            <span className="hint">You can withdraw until a recruiter starts reviewing it.</span>
          </>
        )}
      </div>
    ) : null;

  return (
    <Modal title={title} subtitle={job ? `${job.company} · ${job.location}` : undefined} onClose={onClose} footer={footer}>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="detail-status">
        <StatusPill status={status} />
        <span className="muted">Applied on {formatDate(summary.createdAt)}</span>
      </div>

      {!app && !error ? (
        <div className="skeleton short" aria-busy="true" />
      ) : (
        app && (
          <>
            <h3>Progress</h3>
            <StatusTracker status={app.status} history={app.statusHistory || []} />

            <h3>History</h3>
            <ul className="history">
              {history.map((h, i) => (
                <li key={i}>
                  <div className="row-title">{statusLabel(h.status)}</div>
                  <div className="row-sub">{formatDateTime(h.changedAt)}</div>
                  {h.note && <div className="history-note">{h.note}</div>}
                </li>
              ))}
            </ul>

            {job && (
              <>
                <h3>The job</h3>
                <div className="job-facts">
                  <span className="fact">{typeLabel(job.type)}</span>
                  <span className="fact">{modeLabel(job.workMode)}</span>
                  {salary && <span className="fact">{salary}</span>}
                </div>
              </>
            )}

            <h3>What you sent</h3>
            <p className="detail-text">Resume: {app.resumeFilename || "not recorded"}</p>
            {app.coverLetter ? <p className="detail-text cover">{app.coverLetter}</p> : <p className="muted">No cover letter.</p>}
          </>
        )
      )}
    </Modal>
  );
}