import { useState } from "react";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import FlashMessage from "../FlashMessage";
import Section from "../Section";

const TYPES = [
  { value: "internship", label: "Internship" },
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
];

export default function Preferences({ preferences, onSaved }) {
  const [types, setTypes] = useState(preferences.jobTypes || []);
  const [places, setPlaces] = useState((preferences.preferredLocations || []).join(", "));
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();

  const toggle = (value) => setTypes((t) => (t.includes(value) ? t.filter((x) => x !== value) : [...t, value]));

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFlash("error", "");
    try {
      await api.put("/student/preferences", {
        jobTypes: types,
        preferredLocations: places
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
      });
      setFlash("success", "Saved");
      onSaved();
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section
      id="preferences"
      title="Job preferences"
      description="We use these to rank your recommended jobs. Leave a section empty if you are open to anything."
    >
      <form onSubmit={onSubmit}>
        <div className="subhead first">I am looking for</div>
        <div className="toggle-row">
          {TYPES.map((t) => {
            const on = types.includes(t.value);
            return (
              <label key={t.value} className={`toggle${on ? " on" : ""}`}>
                <input type="checkbox" checked={on} onChange={() => toggle(t.value)} />
                {t.label}
              </label>
            );
          })}
        </div>

        <div className="field">
          <label htmlFor="places">Preferred locations</label>
          <input
            id="places"
            className="input"
            value={places}
            onChange={(e) => setPlaces(e.target.value)}
            placeholder="Lucknow, Noida, Remote"
          />
          <span className="hint">Separate places with commas. Remote jobs always count as a match.</span>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save preferences"}
          </button>
          <FlashMessage flash={flash} />
        </div>
      </form>
    </Section>
  );
}