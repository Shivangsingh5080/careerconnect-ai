import { useState } from "react";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import FlashMessage from "../FlashMessage";
import Icon from "../Icon";
import Section from "../Section";

const BREAKDOWN_LABELS = {
  contact: "Contact details",
  sections: "Resume sections",
  skills: "Skills",
  impact: "Impact and results",
  length: "Length",
};

const SECTION_LABELS = {
  summary: "Summary",
  skills: "Skills",
  education: "Education",
  experience: "Experience",
  projects: "Projects",
  certifications: "Certifications",
};

const CONTACT_LABELS = { email: "Email", phone: "Phone", linkedin: "LinkedIn", github: "GitHub" };

function Check({ ok, children }) {
  return (
    <li className={`check-item${ok ? " ok" : ""}`}>
      <span className="check-mark" aria-hidden="true">
        {ok ? <Icon name="check" size={14} /> : <Icon name="close" size={12} />}
      </span>
      {children}
      <span className="sr-only">{ok ? " found" : " missing"}</span>
    </li>
  );
}

// Everything the analyzer found. profileSkills are the skills already on the student's profile.
export default function AnalysisResults({ analysis, profileSkills, onSkillsAdded }) {
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();

  const found = analysis.skills.map((s) => s.name);
  const inProfile = found.filter((s) => profileSkills.includes(s));
  const notYet = found.filter((s) => !profileSkills.includes(s));

  const add = async (list) => {
    setBusy(true);
    setFlash("error", "");
    try {
      const res = await api.post("/ai/resume/add-skills", { skills: list });
      setFlash("success", res.added.length === 1 ? "1 skill added to your profile" : `${res.added.length} skills added to your profile`);
      onSkillsAdded(res.skills);
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <Section id="breakdown" title="How the score adds up" description="Each part is marked against what recruiters and tracking software look for.">
        <ul className="bars">
          {Object.entries(analysis.breakdown).map(([key, part]) => (
            <li key={key}>
              <div className="bar-label">
                <span>{BREAKDOWN_LABELS[key] || key}</span>
                <span className="muted">
                  {part.score} of {part.max}
                </span>
              </div>
              <div className="bar" role="presentation">
                <span style={{ width: `${(part.score / part.max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <div className="stat-row">
          <div>
            <strong>{analysis.stats.wordCount}</strong> words
          </div>
          <div>
            <strong>{analysis.stats.actionVerbs}</strong> action verbs
          </div>
          <div>
            <strong>{analysis.stats.quantifiedAchievements}</strong> results with numbers
          </div>
        </div>
      </Section>

      <Section id="improve" title="What to improve" description="Fix these in your resume, upload it again, and analyze it once more.">
        {analysis.suggestions.length === 0 ? (
          <p className="muted">Nothing to fix. Your resume covers everything we check.</p>
        ) : (
          <ul className="advice">
            {analysis.suggestions.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )}
        {analysis.strengths.length > 0 && (
          <>
            <div className="subhead">What is already working</div>
            <ul className="advice good">
              {analysis.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section id="found-skills" title="Skills found in your resume" description="Add them to your profile so they count when we rank jobs for you.">
        {found.length === 0 ? (
          <p className="muted">We did not recognise any skills. List the tools and languages you use in a Skills section.</p>
        ) : (
          <>
            {notYet.length > 0 && (
              <>
                <div className="subhead first">Not in your profile yet</div>
                <div className="chips roomy">
                  {notYet.map((s) => (
                    <button key={s} type="button" className="chip chip-add" onClick={() => add([s])} disabled={busy}>
                      <Icon name="plus" size={12} /> {s}
                    </button>
                  ))}
                </div>
                <div className="form-actions">
                  <button className="btn btn-primary" onClick={() => add(notYet)} disabled={busy}>
                    {busy ? "Adding…" : `Add all ${notYet.length} to my profile`}
                  </button>
                </div>
              </>
            )}
            {inProfile.length > 0 && (
              <>
                <div className={`subhead${notYet.length === 0 ? " first" : ""}`}>Already in your profile</div>
                <ul className="chips roomy">
                  {inProfile.map((s) => (
                    <li key={s} className="chip chip-hit">
                      {s}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <FlashMessage flash={flash} />
          </>
        )}
      </Section>

      <Section id="checklist" title="What we found" description="The details recruiters look for first.">
        <div className="check-columns">
          <div>
            <div className="subhead first">Contact details</div>
            <ul className="checks">
              {Object.entries(CONTACT_LABELS).map(([k, label]) => (
                <Check key={k} ok={Boolean(analysis.contact[k])}>
                  {label}
                </Check>
              ))}
            </ul>
          </div>
          <div>
            <div className="subhead first">Sections</div>
            <ul className="checks">
              {Object.entries(SECTION_LABELS).map(([k, label]) => (
                <Check key={k} ok={Boolean(analysis.sections[k])}>
                  {label}
                </Check>
              ))}
            </ul>
          </div>
        </div>
      </Section>
    </div>
  );
}