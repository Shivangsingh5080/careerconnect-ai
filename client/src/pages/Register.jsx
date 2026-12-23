import { useState } from "react";
import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordField from "../components/PasswordField";
import { useAuth } from "../context/auth-context";

const ROLES = [
  { value: "student", label: "I am a student" },
  { value: "recruiter", label: "I am hiring" },
];

export default function Register() {
  const { register } = useAuth();
  const [role, setRole] = useState("student");
  const [form, setForm] = useState({ name: "", email: "", password: "", companyName: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const recruiter = role === "recruiter";
  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const extra = recruiter ? { role, companyName: form.companyName.trim() } : {};
      await register(form.name.trim(), form.email.trim(), form.password, extra);
      // GuestRoute sends the user to the right dashboard as soon as sign-up succeeds
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle={
        recruiter
          ? "Post jobs and review applicants, ranked by how well their skills fit."
          : "Set up your profile, upload your resume and start applying."
      }
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="role-choice" role="radiogroup" aria-label="Account type">
          {ROLES.map((r) => (
            <label key={r.value} className={`toggle${role === r.value ? " on" : ""}`}>
              <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} />
              {r.label}
            </label>
          ))}
        </div>

        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" className="input" value={form.name} onChange={onChange} autoComplete="name" required />
        </div>
        {recruiter && (
          <div className="field">
            <label htmlFor="companyName">Company name</label>
            <input
              id="companyName"
              name="companyName"
              className="input"
              value={form.companyName}
              onChange={onChange}
              autoComplete="organization"
              minLength={2}
              maxLength={100}
              required
            />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">{recruiter ? "Work email" : "Email"}</label>
          <input id="email" name="email" type="email" className="input" value={form.email} onChange={onChange} autoComplete="email" required />
        </div>
        <PasswordField
          id="password"
          label="Password (at least 6 characters)"
          value={form.password}
          onChange={onChange}
          autoComplete="new-password"
          minLength={6}
        />
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}