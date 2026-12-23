import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import FlashMessage from "../components/FlashMessage";
import PageHeader from "../components/PageHeader";
import PasswordField from "../components/PasswordField";
import Section from "../components/Section";
import { useAuth } from "../context/auth-context";
import useFlash from "../hooks/useFlash";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function Settings() {
  const { user, logout } = useAuth();
  const recruiter = user.role === "recruiter";
  const admin = user.role === "admin";
  const base = admin ? "/admin" : recruiter ? "/recruiter" : "/student";
  const minLength = admin ? 8 : 6; // each role has its own account endpoints
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [confirming, setConfirming] = useState(false);
  const [deactivateError, setDeactivateError] = useState("");

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const changePassword = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      return setFlash("error", "The new passwords do not match.");
    }
    if (form.newPassword === form.currentPassword) {
      return setFlash("error", "Choose a new password that is different from the current one.");
    }

    setBusy(true);
    setFlash("error", "");
    try {
     await api.put(`${base}/account/password`, {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setForm(EMPTY);
      setFlash("success", "Password changed. Use it the next time you sign in.");
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async () => {
    setDeactivateError("");
    try {
      await api.del(`${base}/account`);
      logout();
    } catch (err) {
      setDeactivateError(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your account and sign-in." />

      <div className="stack">
        <Section id="account" title="Account">
          <dl className="account-list">
            <dt>Name</dt>
            <dd>{user.name}</dd>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </dl>
          <p className="hint account-hint">
            {admin ? "Admin accounts are managed from the server, so they cannot be deactivated here." : recruiter ? <>To change your company details, go to <Link to="/recruiter/company">Company</Link>.</> : <>To change your name, go to <Link to="/dashboard/profile">My Profile</Link>.</>}
          </p>
        </Section>

        <Section id="password" title="Change password" description="Use at least 6 characters.">
          <form onSubmit={changePassword} className="narrow">
            <PasswordField
              id="currentPassword"
              label="Current password"
              value={form.currentPassword}
              onChange={onChange}
              autoComplete="current-password"
            />
            <PasswordField
              id="newPassword"
              label="New password"
              value={form.newPassword}
              onChange={onChange}
              autoComplete="new-password"
              minLength={minLength}
            />
            <PasswordField
              id="confirmPassword"
              label="Confirm new password"
              value={form.confirmPassword}
              onChange={onChange}
              autoComplete="new-password"
              minLength={6}
            />
            <div className="form-actions">
              <button className="btn btn-primary" disabled={busy}>
                {busy ? "Changing…" : "Change password"}
              </button>
              <FlashMessage flash={flash} />
            </div>
          </form>
        </Section>

        <Section id="session" title="Sign out">
          <div className="settings-row">
            <p className="muted">{recruiter && "All of your jobs will be closed. "}Your account will be switched off and you will be signed
            out. You will not be able to sign in again until an admin turns it back on.</p>
            <button className="btn btn-quiet" onClick={logout}>
              Sign out
            </button>
          </div>
        </Section>

        {!admin && ( <Section id="deactivate" title="Deactivate account" danger>
          <div className="settings-row">
            <p className="muted">
              Your account will be switched off and you will be signed out. You will not be able to sign in again until
              an admin turns it back on.
            </p>
            {!confirming && (
              <button className="btn btn-quiet" onClick={() => setConfirming(true)}>
                Deactivate account
              </button>
            )}
          </div>
          {confirming && (
            <div className="confirm-row confirm-block">
              <span>Deactivate your account now?</span>
              <button className="btn btn-danger btn-small" onClick={deactivate}>
                Yes, deactivate
              </button>
              <button className="btn btn-quiet btn-small" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          )}
          {deactivateError && (
            <div className="alert alert-error" role="alert">
              {deactivateError}
            </div>
          )}
        </Section>
        )}
      </div>
    </>
  );
}