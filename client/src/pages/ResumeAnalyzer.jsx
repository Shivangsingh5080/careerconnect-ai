import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import AnalysisResults from "../components/analyzer/AnalysisResults";
import ScoreRing from "../components/analyzer/ScoreRing";
import PageHeader from "../components/PageHeader";
import { formatDate } from "../utils/format";

export default function ResumeAnalyzer() {
  const [state, setState] = useState(null); // { resume, skills, analysis, current }
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");

  const load = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([api.get("/student/profile"), api.get("/ai/resume/analysis")]);
      setState({
        resume: p.profile.resume && p.profile.resume.filename ? p.profile.resume : null,
        skills: p.profile.skills || [],
        analysis: a.analysis,
        current: Boolean(a.current),
      });
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const analyze = async () => {
    setRunning(true);
    setRunError("");
    try {
      const res = await api.post("/ai/resume/analyze");
      setState((s) => ({ ...s, analysis: res.analysis, current: true }));
    } catch (err) {
      setRunError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const header = <PageHeader title="Resume Analyzer" subtitle="See how your resume scores and which skills it shows." />;

  if (error) {
    return (
      <>
        {header}
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </>
    );
  }

  if (!state) {
    return (
      <>
        {header}
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  const { resume, analysis, current } = state;

  if (!resume) {
    return (
      <>
        {header}
        <div className="panel">
          <div className="empty">
            <h3>Upload a resume to analyze</h3>
            <p>We read your PDF or DOCX, score it, and list the skills it shows. Upload one on My Profile first.</p>
            <Link className="btn btn-primary" to="/dashboard/profile#resume">
              Upload resume
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {header}

      <div className="panel analyzer-top">
        {analysis ? (
          <ScoreRing score={analysis.score} grade={analysis.grade} />
        ) : (
          <div className="score-ring score-empty" aria-hidden="true">
            <div className="score-text">
              <strong>?</strong>
              <span>not scored</span>
            </div>
          </div>
        )}

        <div className="analyzer-summary">
          {analysis ? (
            <>
              <h2>
                {analysis.grade} <span className="muted">resume</span>
              </h2>
              <p className="muted">
                From <strong>{analysis.resumeFilename}</strong>, analyzed on {formatDate(analysis.analyzedAt)}.
              </p>
            </>
          ) : (
            <>
              <h2>Ready to analyze</h2>
              <p className="muted">
                We will score <strong>{resume.filename}</strong> and show what to improve. It takes a moment.
              </p>
            </>
          )}

          {analysis && !current && (
            <div className="alert alert-warn" role="status">
              You uploaded a new resume since this analysis, so these results may be out of date.
            </div>
          )}
          {runError && (
            <div className="alert alert-error" role="alert">
              {runError}
            </div>
          )}

          <div className="form-actions">
            <button className="btn btn-primary" onClick={analyze} disabled={running}>
              {running ? "Analyzing…" : analysis ? (current ? "Analyze again" : "Analyze new resume") : "Analyze my resume"}
            </button>
            <Link className="btn btn-quiet" to="/dashboard/profile#resume">
              Change resume
            </Link>
          </div>
        </div>
      </div>

      {analysis && (
        <div className={current ? "" : "is-stale"}>
          <AnalysisResults
            analysis={analysis}
            profileSkills={state.skills}
            onSkillsAdded={(skills) => setState((s) => ({ ...s, skills }))}
          />
        </div>
      )}
    </>
  );
}