import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import { daysLeft, formatDate, formatSalary, modeLabel, typeLabel } from "../../utils/format";
import { toggleSave } from "../../utils/jobActions";
import FlashMessage from "../FlashMessage";
import Icon from "../Icon";
import StatusPill from "../StatusPill";

// A pop-up with the full job, plus Save and Apply.
// onChanged(id, patch) tells the page behind it what changed, e.g. { isSaved: true }.
export default function JobDetail({ summary, onClose, onChanged }) {
  const [job, setJob] = useState(summary);
  const [loadError, setLoadError] = useState("");
  const [applying, setApplying] = useState(false);
  const [cover, setCover] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsResume, setNeedsResume] = useState(false);
  const [flash, setFlash] = useFlash();
  const closeBtn = useRef(null);

  // Load the full text (description, responsibilities, requirements)
  useEffect(() => {
    let alive = true;
    api
      .get(`/jobs/${summary._id}`)
      .then((d) => alive && setJob((j) => ({ ...j, ...d.job })))
      .catch((e) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [summary._id]);

  // Escape closes, the page behind stops scrolling, and focus returns when the pop-up closes
  useEffect(() => {
    const previous = document.activeElement;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current && closeBtn.current.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous && previous.focus && previous.focus();
    };
  }, [onClose]);

  const save = async () => {
    try {
      const isSaved = await toggleSave(job);
      setJob((j) => ({ ...j, isSaved }));
      onChanged(job._id, { isSaved });
    } catch (err) {
      setFlash("error", err.message);
    }
  };

  const apply = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFlash("error", "");
    setNeedsResume(false);
    try {
      await api.post("/student/applications", { jobId: job._id, coverLetter: cover.trim() || undefined });
      setJob((j) => ({ ...j, applicationStatus: "applied" }));
      setApplying(false);
      setFlash("success", "Application sent. You can follow it in My Applications.");
      onChanged(job._id, { applicationStatus: "applied" });
    } catch (err) {
      if (/resume/i.test(err.message)) setNeedsResume(true);
      else setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  const salary = formatSalary(job);
  const days = daysLeft(job.deadline);
  const closed = days !== null && days < 0;
  const matched = new Set(job.matchedSkills || []);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="job-detail-title">
        <header className="modal-head">
          <div>
            <h2 id="job-detail-title">{job.title}</h2>
            <div className="job-company">
              {job.company} · {job.location}
            </div>
          </div>
          <button ref={closeBtn} type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="modal-body">
          <div className="job-facts">
            <span className="fact">{typeLabel(job.type)}</span>
            <span className="fact">{modeLabel(job.workMode)}</span>
            {salary && <span className="fact">{salary}</span>}
            {job.durationMonths ? <span className="fact">{job.durationMonths} months</span> : null}
            {job.experience && <span className="fact">{job.experience}</span>}
            {job.deadline && <span className={`fact${days !== null && days <= 3 ? " fact-urgent" : ""}`}>Apply by {formatDate(job.deadline)}</span>}
          </div>

          {loadError && (
            <div className="alert alert-error" role="alert">
              {loadError}
            </div>
          )}

          {job.description ? (
            <>
              <h3>About the role</h3>
              <p className="detail-text">{job.description}</p>
            </>
          ) : (
            !loadError && <div className="skeleton short" aria-busy="true" />
          )}

          {job.responsibilities && job.responsibilities.length > 0 && (
            <>
              <h3>What you will do</h3>
              <ul className="detail-list">
                {job.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          )}

          {job.requirements && job.requirements.length > 0 && (
            <>
              <h3>What we look for</h3>
              <ul className="detail-list">
                {job.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          )}

          {job.skills && job.skills.length > 0 && (
            <>
              <h3>Skills</h3>
              <ul className="chips tight">
                {job.skills.map((s) => (
                  <li key={s} className={`chip${matched.has(s) ? " chip-hit" : ""}`}>
                    {s}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <footer className="modal-foot">
          {applying && (
            <form onSubmit={apply} className="apply-form">
              <label htmlFor="cover">Cover letter (optional)</label>
              <textarea
                id="cover"
                className="input textarea"
                rows={4}
                maxLength={1500}
                value={cover}
                onChange={(e) => setCover(e.target.value)}
                placeholder="Say in a few lines why you are a good fit."
              />
              <div className="hint">{cover.length} of 1500 characters. Your saved resume is sent with this application.</div>
              <div className="form-actions">
                <button className="btn btn-primary" disabled={busy}>
                  {busy ? "Sending…" : "Send application"}
                </button>
                <button type="button" className="btn btn-quiet" onClick={() => setApplying(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {needsResume && (
            <div className="alert alert-warn" role="alert">
              You need to upload a resume before you can apply. <Link to="/dashboard/profile#resume">Upload your resume</Link>
            </div>
          )}

          <div className="modal-actions">
            {job.applicationStatus ? (
              <div className="applied-note">
                <StatusPill status={job.applicationStatus} /> <Link to="/dashboard/applications">Track in My Applications</Link>
              </div>
            ) : closed ? (
              <span className="muted">This job is closed.</span>
            ) : (
              !applying && (
                <button type="button" className="btn btn-primary" onClick={() => setApplying(true)}>
                  Apply now
                </button>
              )
            )}
            <button type="button" className={`btn btn-quiet${job.isSaved ? " is-saved" : ""}`} onClick={save} aria-pressed={Boolean(job.isSaved)}>
              <Icon name="saved" size={16} /> {job.isSaved ? "Saved" : "Save job"}
            </button>
            <FlashMessage flash={flash} />
          </div>
        </footer>
      </div>
    </div>
  );
}