import { useEffect, useState } from "react";
import { api } from "../api";
import JobCard from "../components/jobs/JobCard";
import JobDetail from "../components/jobs/JobDetail";
import PageHeader from "../components/PageHeader";
import useJobList from "../hooks/useJobList";

const TYPES = [
  { value: "internship", label: "Internship" },
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
];
const MODES = [
  { value: "onsite", label: "On-site" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
];
const LIMIT = 10;

const toggleIn = (list, value) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

export default function FindJobs() {
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  // The text boxes feed these after a short pause, so a search runs while typing stops, not on every key
  const [search, setSearch] = useState({ q: "", location: "" });
  const [types, setTypes] = useState([]);
  const [modes, setModes] = useState([]);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({ jobs: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [places, setPlaces] = useState([]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch((s) => (s.q === q.trim() && s.location === location.trim() ? s : { q: q.trim(), location: location.trim() }));
    }, 350);
    return () => clearTimeout(t);
  }, [q, location]);

  // A new search starts again from page 1 (search only changes when the text really changed)
  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    api
      .get("/jobs/meta/filters")
      .then((d) => setPlaces(d.locations || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams({ page, limit: LIMIT, sort });
    if (search.q) params.set("q", search.q);
    if (search.location) params.set("location", search.location);
    if (types.length) params.set("type", types.join(","));
    if (modes.length) params.set("workMode", modes.join(","));

    setLoading(true);
    api
      .get(`/jobs?${params}`)
      .then((d) => {
        if (!alive) return;
        setResult(d);
        setError("");
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [search, types, modes, sort, page]);

  // Keeps the list in step with what happened in a card or in the pop-up
  const change = (id, patch) =>
    setResult((r) => ({ ...r, jobs: r.jobs.map((j) => (j._id === id ? { ...j, ...patch } : j)) }));
  const { openJob, setOpenJob, close, onToggleSave, savingId, onDetailChanged } = useJobList(change, setError);

  const filtersOn = Boolean(q || location || types.length || modes.length || sort !== "newest");
  const clear = () => {
    setQ("");
    setLocation("");
    setSearch({ q: "", location: "" });
    setTypes([]);
    setModes([]);
    setSort("newest");
    setPage(1);
  };
  const pickType = (v) => {
    setTypes(toggleIn(types, v));
    setPage(1);
  };
  const pickMode = (v) => {
    setModes(toggleIn(modes, v));
    setPage(1);
  };

  const goToPage = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <PageHeader title="Find Jobs" subtitle="Search internships and jobs, then apply in a few clicks." />

      <form className="panel filters" onSubmit={(e) => e.preventDefault()} role="search">
        <div className="search-row">
          <div className="field">
            <label htmlFor="q">Job title, company or skill</label>
            <input id="q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="react, data analyst, NovaStack" />
          </div>
          <div className="field">
            <label htmlFor="loc">Location</label>
            <input id="loc" className="input" list="job-places" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Any city" />
            <datalist id="job-places">
              {places.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" className="input" value={sort} onChange={(e) => (setSort(e.target.value), setPage(1))}>
              <option value="newest">Newest first</option>
              <option value="deadline">Closing soon</option>
            </select>
          </div>
        </div>

        <div className="filter-groups">
          <fieldset className="filter-group">
            <legend>Type</legend>
            <div className="toggle-row compact">
              {TYPES.map((t) => (
                <label key={t.value} className={`toggle${types.includes(t.value) ? " on" : ""}`}>
                  <input type="checkbox" checked={types.includes(t.value)} onChange={() => pickType(t.value)} />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Work mode</legend>
            <div className="toggle-row compact">
              {MODES.map((m) => (
                <label key={m.value} className={`toggle${modes.includes(m.value) ? " on" : ""}`}>
                  <input type="checkbox" checked={modes.includes(m.value)} onChange={() => pickMode(m.value)} />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
          {filtersOn && (
            <button type="button" className="btn btn-quiet btn-small clear-btn" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="result-count" aria-live="polite">
        {loading && result.jobs.length === 0 ? "Searching…" : `${result.total} ${result.total === 1 ? "job" : "jobs"} found`}
      </div>

      {!loading && result.jobs.length === 0 && !error ? (
        <div className="panel">
          <div className="empty">
            <h3>No jobs match your search</h3>
            <p>Try a shorter keyword, another city, or remove a filter.</p>
            {filtersOn && (
              <button className="btn btn-quiet" onClick={clear}>
                Clear filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={`job-list${loading ? " is-loading" : ""}`} aria-busy={loading}>
          {result.jobs.map((job) => (
            <JobCard key={job._id} job={job} onOpen={setOpenJob} onToggleSave={onToggleSave} saving={savingId === job._id} />
          ))}
        </div>
      )}

      {result.pages > 1 && (
        <nav className="pager" aria-label="Pages of results">
          <button className="btn btn-quiet btn-small" onClick={() => goToPage(page - 1)} disabled={page <= 1 || loading}>
            Previous
          </button>
          <span>
            Page {page} of {result.pages}
          </span>
          <button className="btn btn-quiet btn-small" onClick={() => goToPage(page + 1)} disabled={page >= result.pages || loading}>
            Next
          </button>
        </nav>
      )}

      {openJob && <JobDetail summary={openJob} onClose={close} onChanged={onDetailChanged} />}
    </>
  );
}