import { useState } from "react";
import { api } from "../../api";
import { useAuth } from "../../context/auth-context";
import useFlash from "../../hooks/useFlash";
import Field from "../Field";
import FlashMessage from "../FlashMessage";
import Section from "../Section";

const initialForm = (name, p) => ({
  name,
  phone: p.phone || "",
  location: p.location || "",
  headline: p.headline || "",
  about: p.about || "",
  linkedin: p.linkedin || "",
  github: p.github || "",
  portfolio: p.portfolio || "",
});

export default function PersonalInfo({ profile, onSaved }) {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(() => initialForm(user.name, profile));
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFlash("error", "");
    try {
      await api.put("/student/profile", form);
      updateUser({ name: form.name.trim() }); // keeps the sidebar and greeting in sync
      setFlash("success", "Saved");
      onSaved();
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section id="personal" title="Personal information" description="Recruiters see this when you apply.">
      <form onSubmit={onSubmit}>
        <div className="form-grid">
          <Field id="name" label="Full name" value={form.name} onChange={onChange} required autoComplete="name" />
          <Field id="email" label="Email" value={user.email} readOnly hint="You sign in with this email." />
          <Field
            id="phone"
            label="Phone"
            type="tel"
            value={form.phone}
            onChange={onChange}
            autoComplete="tel"
            placeholder="+91 98765 43210"
          />
          <Field id="location" label="Location" value={form.location} onChange={onChange} placeholder="City, state" />
          <Field
            id="headline"
            label="Headline"
            className="span-2"
            value={form.headline}
            onChange={onChange}
            maxLength={120}
            placeholder="B.Tech CSE student looking for a web development internship"
          />

          <div className="field span-2">
            <label htmlFor="about">About you</label>
            <textarea
              id="about"
              name="about"
              className="input textarea"
              rows={4}
              maxLength={1000}
              value={form.about}
              onChange={onChange}
            />
            <span className="hint">{form.about.length} of 1000 characters. Mention your goals and what you build.</span>
          </div>

          <Field id="linkedin" label="LinkedIn" type="url" value={form.linkedin} onChange={onChange} placeholder="https://linkedin.com/in/..." />
          <Field id="github" label="GitHub" type="url" value={form.github} onChange={onChange} placeholder="https://github.com/..." />
          <Field id="portfolio" label="Portfolio or website" type="url" className="span-2" value={form.portfolio} onChange={onChange} placeholder="https://" />
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
          <FlashMessage flash={flash} />
        </div>
      </form>
    </Section>
  );
}