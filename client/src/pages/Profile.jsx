import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import EducationList from "../components/profile/EducationList";
import PageHeader from "../components/PageHeader";
import PersonalInfo from "../components/profile/PersonalInfo";
import Preferences from "../components/profile/Preferences";
import ResumeCard from "../components/profile/ResumeCard";
import SkillsEditor from "../components/profile/SkillsEditor";
import { api } from "../api";

export default function Profile() {
  const { hash } = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  // Called on first load and again after every change, so the page always shows saved data
  const load = useCallback(
    () =>
      api
        .get("/student/profile")
        .then(setData)
        .catch((e) => setError(e.message)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  // Links such as /dashboard/profile#skills scroll to that section once the page has loaded
  const ready = Boolean(data);
  useEffect(() => {
    if (!ready || !hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ block: "start" });
  }, [ready, hash]);

  if (error) {
    return (
      <>
        <PageHeader title="My Profile" />
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <PageHeader title="My Profile" />
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  const { profile } = data;
  const pct = profile.profileCompletion || 0;

  return (
    <>
      <PageHeader title="My Profile" subtitle="Recruiters read this, and your job matches are built from it.">
        <div className="completion">
          <div>
            <strong>{pct}%</strong> complete
          </div>
          <div className={`meter${pct === 100 ? " full" : ""}`}>
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>
      </PageHeader>

      <div className="stack">
        <PersonalInfo profile={profile} onSaved={load} />
        <ResumeCard resume={profile.resume} onChanged={load} />
        <SkillsEditor skills={profile.skills || []} onChanged={load} />
        <EducationList education={profile.education || []} onChanged={load} />
        <Preferences preferences={profile.preferences || {}} onSaved={load} />
      </div>
    </>
  );
}