import { useState } from "react";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import Field from "../Field";
import FlashMessage from "../FlashMessage";
import Icon from "../Icon";
import Section from "../Section";

const blank = { institution: "", degree: "", fieldOfStudy: "", startYear: "", endYear: "", grade: "" };

function EducationForm({ initial, onCancel, onSaved }) {
  const [form, setForm] = useState({
    institution: initial.institution || "",
    degree: initial.degree || "",
    fieldOfStudy: initial.fieldOfStudy || "",
    startYear: initial.startYear || "",
    endYear: initial.endYear || "",
    grade: initial.grade || "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      institution: form.institution.trim(),
      degree: form.degree.trim(),
      fieldOfStudy: form.fieldOfStudy.trim(),
      grade: form.grade.trim(),
      // Empty years are sent as null so the server skips them
      startYear: form.startYear ? Number(form.startYear) : null,
      endYear: form.endYear ? Number(form.endYear) : null,
    };
    try {
      if (initial._id) await api.put(`/student/education/${initial._id}`, payload);
      else await api.post("/student/education", payload);
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className="edu-form" onSubmit={onSubmit}>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <div className="form-grid">
        <Field id="institution" label="College or school" className="span-2" value={form.institution} onChange={onChange} required />
        <Field id="degree" label="Degree" value={form.degree} onChange={onChange} required placeholder="B.Tech" />
        <Field id="fieldOfStudy" label="Field of study" value={form.fieldOfStudy} onChange={onChange} placeholder="Computer Science" />
        <Field id="startYear" label="Start year" type="number" min="1990" max="2100" value={form.startYear} onChange={onChange} />
        <Field id="endYear" label="End year (or expected)" type="number" min="1990" max="2100" value={form.endYear} onChange={onChange} />
        <Field id="grade" label="CGPA or percentage" value={form.grade} onChange={onChange} placeholder="8.4 CGPA" />
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : initial._id ? "Save changes" : "Add education"}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function EducationList({ education, onChanged }) {
  const [editing, setEditing] = useState(null); // null, "new", or the id of the entry being edited
  const [confirmId, setConfirmId] = useState(null);
  const [flash, setFlash] = useFlash();

  const saved = () => {
    setEditing(null);
    setFlash("success", "Saved");
    onChanged();
  };

  const remove = async (id) => {
    try {
      await api.del(`/student/education/${id}`);
      setConfirmId(null);
      onChanged();
    } catch (err) {
      setFlash("error", err.message);
    }
  };

  return (
    <Section id="education" title="Education" description="Add your degree and any school results you want recruiters to see.">
      {education.length === 0 && editing !== "new" && <p className="muted">No education added yet.</p>}

      {education.length > 0 && (
        <ul className="edu-list">
          {education.map((e) =>
            editing === e._id ? (
              <li key={e._id} className="edu-item">
                <div className="edu-edit">
                  <EducationForm initial={e} onCancel={() => setEditing(null)} onSaved={saved} />
                </div>
              </li>
            ) : (
              <li key={e._id} className="edu-item">
                <div>
                  <div className="row-title">
                    {e.degree}
                    {e.fieldOfStudy ? `, ${e.fieldOfStudy}` : ""}
                  </div>
                  <div className="row-sub">{e.institution}</div>
                  <div className="row-sub">
                    {[[e.startYear, e.endYear].filter(Boolean).join(" – "), e.grade].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <div className="item-actions">
                  {confirmId === e._id ? (
                    <div className="confirm-row">
                      <span>Delete?</span>
                      <button className="btn btn-danger btn-small" onClick={() => remove(e._id)}>
                        Delete
                      </button>
                      <button className="btn btn-quiet btn-small" onClick={() => setConfirmId(null)}>
                        Keep
                      </button>
                    </div>
                  ) : (
                    <>
                      <button className="btn btn-quiet btn-small" onClick={() => setEditing(e._id)} aria-label={`Edit ${e.degree}`}>
                        <Icon name="edit" size={16} /> Edit
                      </button>
                      <button className="btn btn-quiet btn-small" onClick={() => setConfirmId(e._id)} aria-label={`Delete ${e.degree}`}>
                        <Icon name="trash" size={16} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            )
          )}
        </ul>
      )}

      {editing === "new" ? (
        <EducationForm initial={blank} onCancel={() => setEditing(null)} onSaved={saved} />
      ) : (
        <button className="btn btn-quiet" onClick={() => setEditing("new")}>
          <Icon name="plus" size={16} /> Add education
        </button>
      )}

      <FlashMessage flash={flash} />
    </Section>
  );
}