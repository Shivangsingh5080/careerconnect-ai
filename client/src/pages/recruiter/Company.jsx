import { useEffect, useState } from "react";
import { api } from "../../api";
import Field from "../../components/Field";
import FlashMessage from "../../components/FlashMessage";
import PageHeader from "../../components/PageHeader";
import Section from "../../components/Section";
import useFlash from "../../hooks/useFlash";

const SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"];

export default function Company() {
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();

  useEffect(() => {
    let alive = true;
    api
      .get("/recruiter/company")
      .then((d) => alive && setForm(d.company))
      .catch((e) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFlash("error", "");
    try {
      const d = await api.put("/recruiter/company", form);
      setForm(d.company);
      setFlash("success", "Saved. Your jobs now show the updated company details.");
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  const header = <PageHeader title="Company" subtitle="Students see this next to every job you post." />;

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

  return (
    <>
      {header}
      <Section id="company" title="Company details">
        <form onSubmit={onSubmit}>
          <div className="form-grid">
            <Field id="companyName" label="Company name" className="span-2" value={form.companyName} onChange={onChange} required minLength={2} maxLength={100} />
            <Field id="location" label="Location" value={form.location} onChange={onChange} placeholder="Noida" maxLength={100} />
            <Field id="industry" label="Industry" value={form.industry} onChange={onChange} placeholder="Software" maxLength={80} />
            <div className="field">
              <label htmlFor="size">Company size</label>
              <select id="size" name="size" className="input" value={form.size} onChange={onChange}>
                <option value="">Not specified</option>
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s} people
                  </option>
                ))}
              </select>
            </div>
            <Field id="website" label="Website" type="url" value={form.website} onChange={onChange} placeholder="https://example.com" />
            <Field id="phone" label="Contact phone" type="tel" value={form.phone} onChange={onChange} placeholder="+91 98765 43210" />
            <div className="field span-2">
              <label htmlFor="about">About the company</label>
              <textarea id="about" name="about" className="input textarea" rows={5} maxLength={1500} value={form.about} onChange={onChange} />
              <span className="hint">{form.about.length} of 1500 characters</span>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save company"}
            </button>
            <FlashMessage flash={flash} />
          </div>
        </form>
      </Section>
    </>
  );
}