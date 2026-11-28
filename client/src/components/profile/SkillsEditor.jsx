import { useEffect, useState } from "react";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import FlashMessage from "../FlashMessage";
import Icon from "../Icon";
import Section from "../Section";

export default function SkillsEditor({ skills, onChanged }) {
  const [text, setText] = useState("");
  const [popular, setPopular] = useState([]);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();

  // Skills that current openings ask for, offered as one-click suggestions
  useEffect(() => {
    let alive = true;
    api
      .get("/jobs/meta/filters")
      .then((d) => alive && setPopular(d.skills || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const add = async (list) => {
    const clean = list.map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (clean.length === 0) return;

    setBusy(true);
    setFlash("error", "");
    try {
      await api.post("/student/skills", { skills: clean });
      setText("");
      onChanged();
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (skill) => {
    try {
      await api.del(`/student/skills/${encodeURIComponent(skill)}`);
      onChanged();
    } catch (err) {
      setFlash("error", err.message);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    add(text.split(","));
  };

  const suggestions = popular.filter((s) => !skills.includes(s)).slice(0, 12);

  return (
    <Section
      id="skills"
      title="Skills"
      description="Your skills decide which jobs we recommend, so add everything you can do."
    >
      <form className="add-row" onSubmit={onSubmit}>
        <input
          className="input"
          aria-label="Add skills"
          placeholder="Type a skill, or several separated by commas"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn btn-primary" disabled={busy || !text.trim()}>
          Add
        </button>
      </form>

      {skills.length === 0 ? (
        <p className="muted">No skills yet. Try react, python or sql.</p>
      ) : (
        <ul className="chips roomy" aria-label="Your skills">
          {skills.map((s) => (
            <li key={s} className="chip chip-skill">
              {s}
              <button type="button" aria-label={`Remove ${s}`} onClick={() => remove(s)}>
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {suggestions.length > 0 && (
        <>
          <div className="subhead">Skills employers are asking for right now</div>
          <div className="chips roomy">
            {suggestions.map((s) => (
              <button key={s} type="button" className="chip chip-add" onClick={() => add([s])} disabled={busy}>
                <Icon name="plus" size={12} /> {s}
              </button>
            ))}
          </div>
        </>
      )}

      <FlashMessage flash={flash} />
    </Section>
  );
}