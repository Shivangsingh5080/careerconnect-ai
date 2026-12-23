import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import { api } from "../../api";
import { formatDate } from "../../utils/format";

const ROLES = ["student", "recruiter", "admin"];
const STATUSES = ["active", "inactive"];

export default function Users() {
  const [params, setParams] = useSearchParams();
  const role = ROLES.includes(params.get("role")) ? params.get("role") : "";
  const status = STATUSES.includes(params.get("status")) ? params.get("status") : "";
  const search = params.get("search") || "";
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);

  const [text, setText] = useState(search);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Filters live in the address bar, so links like /admin/users?role=recruiter work
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  useEffect(() => setText(search), [search]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page) });
    if (role) qs.set("role", role);
    if (status) qs.set("status", status);
    if (search) qs.set("search", search);
    api
      .get(`/admin/users?${qs}`)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError("");
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [role, status, search, page]);

  const header = <PageHeader title="Users" subtitle="Every student, recruiter and admin on the platform." />;

  const submit = (e) => {
    e.preventDefault();
    update({ search: text.trim() });
  };

  return (
    <>
      {header}

      <form className="filters" onSubmit={submit} role="search">
        <div className="field grow">
          <label htmlFor="userSearch">Search</label>
          <input id="userSearch" className="input" type="search" placeholder="Name, email or company" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} />
        </div>
        <div className="field">
          <label htmlFor="roleFilter">Role</label>
          <select id="roleFilter" className="input" value={role} onChange={(e) => update({ role: e.target.value })}>
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="recruiter">Recruiters</option>
            <option value="admin">Admins</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="statusFilter">Account</label>
          <select id="statusFilter" className="input" value={status} onChange={(e) => update({ status: e.target.value })}>
            <option value="">Active and deactivated</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>
        <div className="field filter-go">
          <button className="btn btn-primary">Search</button>
        </div>
      </form>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!data && !error && <div className="skeleton" aria-busy="true" />}

      {data && (
        <>
          <p className="muted admin-note">
            {data.total} {data.total === 1 ? "account" : "accounts"}
          </p>

          {data.users.length === 0 ? (
            <section className="panel">
              <div className="empty">
                <h3>No accounts match</h3>
                <p>Try a different search or clear the filters.</p>
              </div>
            </section>
          ) : (
            <ul className={`rows panel admin-list${loading ? " is-loading" : ""}`} aria-busy={loading}>
              {data.users.map((u) => (
                <li key={u._id} className="row">
                  <div>
                    <Link to={`/admin/users/${u._id}`} className="row-title">
                      {u.name}
                    </Link>
                    <div className="row-sub">
                      {u.email}
                      {u.company && ` · ${u.company.name}`}
                    </div>
                  </div>
                  <div className="row-end">
                    <span className="row-date">Joined {formatDate(u.createdAt)}</span>
                    {u.company && u.company.verified && <span className="pill pill-verified">Verified</span>}
                    {!u.isActive && <span className="pill pill-inactive">Deactivated</span>}
                    <span className={`pill pill-${u.role}`}>{u.role}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {data.pages > 1 && (
            <div className="pager">
              <button className="btn btn-quiet btn-small" disabled={data.page <= 1} onClick={() => update({ page: String(data.page - 1) })}>
                Previous
              </button>
              <span>
                Page {data.page} of {data.pages}
              </span>
              <button className="btn btn-quiet btn-small" disabled={data.page >= data.pages} onClick={() => update({ page: String(data.page + 1) })}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}