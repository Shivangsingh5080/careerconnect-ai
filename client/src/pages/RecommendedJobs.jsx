import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import JobCard from "../components/jobs/JobCard";
import JobDetail from "../components/jobs/JobDetail";
import PageHeader from "../components/PageHeader";
import useJobList from "../hooks/useJobList";

export default function RecommendedJobs() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/ai/recommendations?limit=30")
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  // A job you just applied to is no longer a recommendation
  const change = (id, patch) =>
    setData((d) => ({
      ...d,
      jobs: d.jobs.flatMap((j) => {
        if (j._id !== id) return [j];
        if (patch.applicationStatus) return [];
        return [{ ...j, ...patch }];
      }),
    }));
  const { openJob, setOpenJob, close, onToggleSave, savingId, onDetailChanged } = useJobList(change, setError);

  const header = <PageHeader title="Recommended Jobs" subtitle="Ranked by how well your skills and preferences fit each job." />;

  if (!data && !error) {
    return (
      <>
        {header}
        <div className="skeleton" aria-busy="true" />
      </>
    );
  }

  if (!data) {
    return (
      <>
        {header}
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </>
    );
  }

  return (
    <>
      {header}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {data.needsSkills ? (
        <div className="panel">
          <div className="empty">
            <h3>We need your skills first</h3>
            <p>Add skills to your profile, or let the Resume Analyzer read your resume, and we will rank jobs for you.</p>
            <Link className="btn btn-primary" to="/dashboard/profile#skills">
              Add skills
            </Link>
          </div>
        </div>
      ) : data.jobs.length === 0 ? (
        <div className="panel">
          <div className="empty">
            <h3>No strong matches right now</h3>
            <p>Add more skills to widen your matches, or browse every opening yourself.</p>
            <div className="form-actions">
              <Link className="btn btn-primary" to="/dashboard/profile#skills">
                Add more skills
              </Link>
              <Link className="btn btn-quiet" to="/dashboard/jobs">
                Browse all jobs
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          <p className="muted rec-note">
            Based on {data.basedOnSkills.length} {data.basedOnSkills.length === 1 ? "skill" : "skills"} in your profile and resume.
            Green skills are ones you already have.
          </p>
          <div className="job-list">
            {data.jobs.map((job) => (
              <JobCard key={job._id} job={job} onOpen={setOpenJob} onToggleSave={onToggleSave} saving={savingId === job._id} />
            ))}
          </div>
        </>
      )}

      {openJob && <JobDetail summary={openJob} onClose={close} onChanged={onDetailChanged} />}
    </>
  );
}