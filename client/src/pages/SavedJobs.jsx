import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import JobCard from "../components/jobs/JobCard";
import JobDetail from "../components/jobs/JobDetail";
import PageHeader from "../components/PageHeader";
import useJobList from "../hooks/useJobList";

export default function SavedJobs() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/student/saved")
      // every job in this list is saved by definition
      .then((d) => alive && setJobs(d.jobs.map((j) => ({ ...j, isSaved: true }))))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  // Un-saving removes the card from this page
  const change = (id, patch) =>
    setJobs((list) => list.flatMap((j) => (j._id !== id ? [j] : patch.isSaved === false ? [] : [{ ...j, ...patch }])));
  const { openJob, setOpenJob, close, onToggleSave, savingId, onDetailChanged } = useJobList(change, setError);

  const header = <PageHeader title="Saved Jobs" subtitle="Jobs you bookmarked to come back to." />;

  if (!jobs && !error) {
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

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {jobs && jobs.length === 0 && (
        <div className="panel">
          <div className="empty">
            <h3>No saved jobs yet</h3>
            <p>Tap Save on any job to keep it here until you are ready to apply.</p>
            <Link className="btn btn-primary" to="/dashboard/jobs">
              Find jobs
            </Link>
          </div>
        </div>
      )}

      {jobs && jobs.length > 0 && (
        <div className="job-list">
          {jobs.map((job) => (
            <JobCard key={job._id} job={job} onOpen={setOpenJob} onToggleSave={onToggleSave} saving={savingId === job._id} />
          ))}
        </div>
      )}

      {openJob && <JobDetail summary={openJob} onClose={close} onChanged={onDetailChanged} />}
    </>
  );
}