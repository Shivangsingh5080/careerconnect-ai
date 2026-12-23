import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api";
import FlashMessage from "../../components/FlashMessage";
import PageHeader from "../../components/PageHeader";
import Section from "../../components/Section";
import StatusPill from "../../components/StatusPill";
import useFlash from "../../hooks/useFlash";
import { formatBytes, formatDate, formatDateTime, statusLabel } from "../../utils/format";

const NEXT_STATUSES = ["under_review", "shortlisted", "interview", "hired", "rejected"];

// Only web addresses become links, so a stored "javascript:" address can never run
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

function ExternalLink({ href, children }) {
  const url = safeUrl(href);
  if (!href) return null;
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    <span>{href}</span>
  );
}

export default function ApplicantDetail() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [error, setError] = useState("");
  const [next, setNext] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [fileFlash, setFileFlash] = useFlash();

  useEffect(() => {
    let alive = true;
    setApp(null);
    setError("");
    api
      .get(`/recruiter/applications/${id}`)
      .then((d) => alive && setApp(d.application))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  const back = (
    <Link to="/recruiter/applicants" className="btn btn-quiet">
      Back to applicants
    </Link>
  );

  if (error) {
    return (
      <>
        <PageHeader title="Applicant">{back}</PageHeader>
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </>
    );
  }
  if (!app) {
    return (
      <>
        <PageHeader title="Applicant">{back}</PageHeader>
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  const s = app.student;
  const name = s ? s.name : "Former student";
  const history = [...(app.statusHistory || [])].reverse();

  const changeStatus = async (e) => {
    e.preventDefault();
    if (!next) return;
    setBusy(true);
    setFlash("error", "");
    try {
      const d = await api.put(`/recruiter/applications/${id}/status`, { status: next, note: note.trim() });
      setApp({ ...app, status: d.application.status, statusHistory: d.application.statusHistory });
      setNext("");
      setNote("");
      setFlash("success", `Moved to ${statusLabel(d.application.status)}. The student can see this now.`);
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  const downloadResume = async () => {
    setFileFlash("error", "");
    try {
      await api.download(`/recruiter/applications/${id}/resume`, s.resume.filename);
    } catch (err) {
      setFileFlash("error", err.message);
    }
  };

  const scoreTone = app.match.score >= 70 ? "good" : app.match.score >= 40 ? "mid" : "low";

  return (
    <>
      <PageHeader title={name} subtitle={`Applied for ${app.job.title} on ${formatDate(app.createdAt)}`}>
        {back}
      </PageHeader>

      <div className="detail-grid">
        <div className="detail-main">
          <Section id="match" title={`Match with ${app.job.title}`}>
            <div className="score-row">
              <div className={`score-big score-${scoreTone}`}>{app.match.score}%</div>
              <p className="muted">Based on the skills this job asks for and the skills on the student's profile.</p>
            </div>
            {app.match.matchedSkills.length > 0 && (
              <>
                <div className="subhead">Has these skills</div>
                <ul className="chips" aria-label="Skills the student has">
                  {app.match.matchedSkills.map((k) => (
                    <li key={k} className="chip chip-skill">
                      {k}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {app.match.missingSkills.length > 0 && (
              <>
                <div className="subhead">Does not list</div>
                <ul className="chips" aria-label="Skills the student is missing">
                  {app.match.missingSkills.map((k) => (
                    <li key={k} className="chip chip-missing">
                      {k}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>

          <Section id="cover" title="Cover letter">
            {app.coverLetter ? <p className="cover-letter">{app.coverLetter}</p> : <p className="muted">This student did not write a cover letter.</p>}
          </Section>

          {s && (
            <>
              {s.about && (
                <Section id="about" title="About">
                  <p className="cover-letter">{s.about}</p>
                </Section>
              )}
              <Section id="skills-all" title="All skills">
                {s.skills.length === 0 ? (
                  <p className="muted">No skills added.</p>
                ) : (
                  <ul className="chips" aria-label="All skills">
                    {s.skills.map((k) => (
                      <li key={k} className="chip chip-skill">
                        {k}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
              <Section id="education" title="Education">
                {s.education.length === 0 ? (
                  <p className="muted">No education added.</p>
                ) : (
                  <ul className="rows">
                    {s.education.map((e) => (
                      <li key={e._id || `${e.institution}-${e.degree}`} className="row">
                        <div>
                          <div className="row-title">
                            {e.degree}
                            {e.fieldOfStudy ? `, ${e.fieldOfStudy}` : ""}
                          </div>
                          <div className="row-sub">{e.institution}</div>
                          <div className="row-sub">{[[e.startYear, e.endYear].filter(Boolean).join(" – "), e.grade].filter(Boolean).join(" · ")}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </>
          )}
        </div>

        <div className="detail-side">
          <Section id="status" title="Status">
            <div className="status-now">
              <StatusPill status={app.status} />
            </div>
            <form onSubmit={changeStatus}>
              <div className="field">
                <label htmlFor="newStatus">Move to</label>
                <select id="newStatus" className="input" value={next} onChange={(e) => setNext(e.target.value)}>
                  <option value="">Choose a stage</option>
                  {NEXT_STATUSES.filter((x) => x !== app.status).map((x) => (
                    <option key={x} value={x}>
                      {statusLabel(x)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="note">Note for the student (optional)</label>
                <textarea id="note" className="input textarea" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Interview on Monday, 11 am, online." />
                <span className="hint">{note.length} of 500 characters</span>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" disabled={busy || !next}>
                  {busy ? "Updating…" : "Update status"}
                </button>
              </div>
              <FlashMessage flash={flash} />
            </form>

            <div className="subhead">History</div>
            <ul className="history">
              {history.map((h, i) => (
                <li key={h._id || i}>
                  <div>
                    <StatusPill status={h.status} />
                  </div>
                  <span className="muted">{formatDateTime(h.changedAt || h.at || h.date || h.createdAt)}</span>
                  {h.note && <span className="history-note">{h.note}</span>}
                </li>
              ))}
            </ul>
          </Section>

          {s && (
            <Section id="contact" title="Contact">
              <dl className="kv">
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${s.email}`}>{s.email}</a>
                </dd>
                {s.phone && (
                  <>
                    <dt>Phone</dt>
                    <dd>
                      <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>
                    </dd>
                  </>
                )}
                {s.location && (
                  <>
                    <dt>Location</dt>
                    <dd>{s.location}</dd>
                  </>
                )}
                {s.linkedin && (
                  <>
                    <dt>LinkedIn</dt>
                    <dd>
                      <ExternalLink href={s.linkedin}>{s.linkedin}</ExternalLink>
                    </dd>
                  </>
                )}
                {s.github && (
                  <>
                    <dt>GitHub</dt>
                    <dd>
                      <ExternalLink href={s.github}>{s.github}</ExternalLink>
                    </dd>
                  </>
                )}
                {s.portfolio && (
                  <>
                    <dt>Portfolio</dt>
                    <dd>
                      <ExternalLink href={s.portfolio}>{s.portfolio}</ExternalLink>
                    </dd>
                  </>
                )}
              </dl>
            </Section>
          )}

          <Section id="resume" title="Resume">
            {s && s.resume ? (
              <>
                <p className="resume-file">
                  <strong>{s.resume.filename}</strong>
                  <span className="muted">
                    {[s.resume.size ? formatBytes(s.resume.size) : "", s.resume.uploadedAt ? `uploaded ${formatDate(s.resume.uploadedAt)}` : ""].filter(Boolean).join(" · ")}
                  </span>
                </p>
                {s.resumeScore != null && <p className="muted">Resume score: {s.resumeScore} out of 100</p>}
                <button className="btn btn-quiet" onClick={downloadResume}>
                  Download resume
                </button>
                <FlashMessage flash={fileFlash} />
              </>
            ) : (
              <p className="muted">This student has not uploaded a resume.</p>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}