import { daysLeft, formatSalary, modeLabel, typeLabel } from "../../utils/format";
import Icon from "../Icon";
import StatusPill from "../StatusPill";

const SHOWN_SKILLS = 5;

export default function JobCard({ job, onOpen, onToggleSave, saving }) {
  const salary = formatSalary(job);
  const days = daysLeft(job.deadline);
  const matched = new Set(job.matchedSkills || []);
  const skills = job.skills || [];

  return (
    <article className="job-card">
      <div className="job-main">
        <div className="job-top">
          <h2 className="job-title">
            <button type="button" className="link-btn" onClick={() => onOpen(job)}>
              {job.title}
            </button>
          </h2>
          {job.matchScore !== undefined && (
            <div className="match" title="How well your skills fit this job">
              <strong>{job.matchScore}%</strong> match
            </div>
          )}
        </div>

        <div className="job-company">
          {job.company} · {job.location}
        </div>

        <div className="job-facts">
          <span className="fact">{typeLabel(job.type)}</span>
          <span className="fact">{modeLabel(job.workMode)}</span>
          {salary && <span className="fact">{salary}</span>}
          {job.type === "internship" && job.durationMonths ? <span className="fact">{job.durationMonths} months</span> : null}
          {days !== null && days >= 0 && (
            <span className={`fact${days <= 3 ? " fact-urgent" : ""}`}>
              {days === 0 ? "Closes today" : days === 1 ? "1 day left" : `${days} days left`}
            </span>
          )}
        </div>

        {skills.length > 0 && (
          <ul className="chips tight" aria-label="Skills">
            {skills.slice(0, SHOWN_SKILLS).map((s) => (
              <li key={s} className={`chip${matched.has(s) ? " chip-hit" : ""}`}>
                {s}
              </li>
            ))}
            {skills.length > SHOWN_SKILLS && <li className="chip chip-more">+{skills.length - SHOWN_SKILLS}</li>}
          </ul>
        )}

        {job.matchedSkills && job.missingSkills && job.missingSkills.length > 0 && (
          <p className="job-gap">
            To strengthen your match, learn: <strong>{job.missingSkills.slice(0, 4).join(", ")}</strong>
          </p>
        )}
      </div>

      <div className="job-side">
        {job.applicationStatus && <StatusPill status={job.applicationStatus} />}
        <button
          type="button"
          className={`save-btn${job.isSaved ? " on" : ""}`}
          onClick={() => onToggleSave(job)}
          disabled={saving}
          aria-pressed={Boolean(job.isSaved)}
          aria-label={job.isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
        >
          <Icon name="saved" size={18} />
          {job.isSaved ? "Saved" : "Save"}
        </button>
        <button type="button" className="btn btn-quiet btn-small" onClick={() => onOpen(job)}>
          {job.applicationStatus ? "View" : "View and apply"}
        </button>
      </div>
    </article>
  );
}