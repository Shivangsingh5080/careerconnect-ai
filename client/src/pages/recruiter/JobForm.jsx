import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api";
import Field from "../../components/Field";
import FlashMessage from "../../components/FlashMessage";
import PageHeader from "../../components/PageHeader";
import Section from "../../components/Section";
import useFlash from "../../hooks/useFlash";

const BLANK = {
  title: "",
  location: "",
  type: "internship",
  workMode: "onsite",
  openings: "1",
  experience: "Fresher",
  durationMonths: "",
  salaryMin: "",
  salaryMax: "",
  salaryPeriod: "month",
  deadline: "",
  skills: "",
  description: "",
  responsibilities: "",
  requirements: "",
};

// Dates are handled in India time, the same way the server reads them
const dayInIndia = (value) => (value ? new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "");

const fromJob = (job) => ({
  title: job.title || "",
  location: job.location || "",
  type: job.type || "internship",
  workMode: job.workMode || "onsite",
  openings: String(job.openings ?? 1),
  experience: job.experience || "Fresher",
  durationMonths: job.durationMonths != null ? String(job.durationMonths) : "",
  salaryMin: job.salaryMin != null ? String(job.salaryMin) : "",
  salaryMax: job.salaryMax != null ? String(job.salaryMax) : "",
  salaryPeriod: job.salaryPeriod || "month",
  deadline: dayInIndia(job.deadline),
  skills: (job.skills || []).join(", "),
  description: job.description || "",
  responsibilities: (job.responsibilities || []).join("\n"),
  requirements: (job.requirements || []).join("\n"),
});

// The server accepts text lists (commas for skills, new lines for the others) and cleans them itself
const toPayload = (f) => ({
  title: f.title.trim(),
  location: f.location.trim(),
  type: f.type,
  workMode: f.workMode,
  openings: f.openings,
  experience: f.experience.trim(),
  durationMonths: f.type === "internship" ? f.durationMonths : "",
  salaryMin: f.salaryMin,
  salaryMax: f.salaryMax,
  salaryPeriod: f.salaryPeriod,
  deadline: f.deadline,
  skills: f.skills,
  description: f.description.trim(),
  responsibilities: f.responsibilities,
  requirements: f.requirements,
});

const skillList = (text) => [...new Set(text.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))];

export default function JobForm() {
  const { id } = useParams(); // present on /recruiter/jobs/:id/edit, missing when posting
  const editing = Boolean(id);

  const [form, setForm] = useState(editing ? null : BLANK);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState(null);
  const [flash, setFlash] = useFlash();

  useEffect(() => {
    if (!editing) return;
    let alive = true;
    api
      .get(`/recruiter/jobs/${id}`)
      .then((d) => alive && setForm(fromJob(d.job)))
      .catch((e) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [editing, id]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.salaryMin !== "" && form.salaryMax !== "" && Number(form.salaryMin) > Number(form.salaryMax)) {
      return setFlash("error", "Minimum pay cannot be higher than maximum pay.");
    }

    setBusy(true);
    setFlash("error", "");
    try {
      if (editing) {
        const d = await api.put(`/recruiter/jobs/${id}`, toPayload(form));
        setForm(fromJob(d.job)); // shows the cleaned version, for example "nodejs" saved as "node.js"
        setFlash("success", "Saved. Students see the updated job straight away.");
      } else {
        const d = await api.post("/recruiter/jobs", toPayload(form));
        setPosted(d.job);
      }
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  const title = editing ? "Edit job" : "Post a job";
  const header = (
    <PageHeader title={title} subtitle={editing ? "Changes show to students as soon as you save." : "Students whose skills match will see it first."}>
      <Link to="/recruiter/jobs" className="btn btn-quiet">
        Back to my jobs
      </Link>
    </PageHeader>
  );

  if (posted) {
    return (
      <>
        <PageHeader title="Job posted" />
        <section className="panel">
          <div className="empty">
            <h3>{posted.title} is live</h3>
            <p>Students can find it now. You will see applicants on the Applicants page as they come in.</p>
            <div className="form-actions center">
              <Link to="/recruiter/jobs" className="btn btn-primary">
                View my jobs
              </Link>
              <button
                className="btn btn-quiet"
                onClick={() => {
                  setPosted(null);
                  setForm(BLANK);
                }}
              >
                Post another job
              </button>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (loadError) {
    return (
      <>
        {header}
        <div className="alert alert-error" role="alert">
          {loadError}
        </div>
      </>
    );
  }
  if (!form) {
    return (
      <>
        {header}
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  const skills = skillList(form.skills);
  const today = dayInIndia(new Date());

  return (
    <>
      {header}
      <form onSubmit={onSubmit} className="stack">
        <Section id="basics" title="The role">
          <div className="form-grid">
            <Field id="title" label="Job title" className="span-2" value={form.title} onChange={onChange} required minLength={3} maxLength={120} placeholder="MERN Stack Intern" />
            <div className="field">
              <label htmlFor="type">Type</label>
              <select id="type" name="type" className="input" value={form.type} onChange={onChange}>
                <option value="internship">Internship</option>
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="workMode">Work mode</label>
              <select id="workMode" name="workMode" className="input" value={form.workMode} onChange={onChange}>
                <option value="onsite">On-site</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <Field id="location" label="Location" value={form.location} onChange={onChange} required minLength={2} maxLength={100} placeholder="Lucknow" hint="For remote jobs, write Remote." />
            <Field id="openings" label="Openings" type="number" min="1" max="1000" value={form.openings} onChange={onChange} required />
            <Field id="experience" label="Experience" value={form.experience} onChange={onChange} maxLength={60} placeholder="Fresher" />
            {form.type === "internship" && (
              <Field id="durationMonths" label="Duration (months)" type="number" min="1" max="24" value={form.durationMonths} onChange={onChange} placeholder="3" />
            )}
            <Field
              id="deadline"
              label="Apply by"
              type="date"
              min={today}
              value={form.deadline}
              onChange={onChange}
              hint="The job closes at the end of this day. Leave empty for no deadline."
            />
          </div>
        </Section>

        <Section id="pay" title="Pay" description="Optional, but jobs with pay listed get more applications.">
          <div className="form-grid">
            <Field id="salaryMin" label="Minimum" type="number" min="0" value={form.salaryMin} onChange={onChange} placeholder="8000" />
            <Field id="salaryMax" label="Maximum" type="number" min="0" value={form.salaryMax} onChange={onChange} placeholder="15000" />
            <div className="field">
              <label htmlFor="salaryPeriod">Paid</label>
              <select id="salaryPeriod" name="salaryPeriod" className="input" value={form.salaryPeriod} onChange={onChange}>
                <option value="month">Per month</option>
                <option value="year">Per year</option>
              </select>
            </div>
          </div>
        </Section>

        <Section id="skills-section" title="Skills" description="Students are matched to your job by these skills.">
          <div className="field">
            <label htmlFor="skills">Required skills</label>
            <input id="skills" name="skills" className="input" value={form.skills} onChange={onChange} placeholder="react, node.js, mongodb" />
            <span className="hint">Separate skills with commas. Names such as nodejs are saved as node.js so they match students.</span>
          </div>
          {skills.length > 0 && (
            <ul className="chips tight" aria-label="Skills you entered">
              {skills.map((s) => (
                <li key={s} className="chip chip-skill">
                  {s}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="details" title="Details">
          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea id="description" name="description" className="input textarea" rows={6} minLength={30} maxLength={3000} required value={form.description} onChange={onChange} placeholder="What will the person work on, and what will they learn?" />
            <span className="hint">{form.description.length} of 3000 characters. At least 30.</span>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="responsibilities">Responsibilities</label>
              <textarea id="responsibilities" name="responsibilities" className="input textarea" rows={5} value={form.responsibilities} onChange={onChange} />
              <span className="hint">One per line, up to 10.</span>
            </div>
            <div className="field">
              <label htmlFor="requirements">Requirements</label>
              <textarea id="requirements" name="requirements" className="input textarea" rows={5} value={form.requirements} onChange={onChange} />
              <span className="hint">One per line, up to 10.</span>
            </div>
          </div>
        </Section>

        <div className="form-actions sticky-actions">
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save changes" : "Post job"}
          </button>
          <Link to="/recruiter/jobs" className="btn btn-quiet">
            Cancel
          </Link>
          <FlashMessage flash={flash} />
        </div>
      </form>
    </>
  );
}