import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/auth-context";

// Dashboard pages: only for signed-in students
export function ProtectedRoute() {
  const { user, loading, logout } = useAuth();

  if (loading) return <div className="center-screen">Loading your account…</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== "student") {
    return (
      <div className="center-screen">
        <div className="notice">
          <h1>This area is for students</h1>
          <p>Your account is set up as {user.role}. The {user.role} dashboard is not available yet.</p>
          <button className="btn btn-quiet" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    );
  }
  return <Outlet />;
}

// Login and register pages: signed-in users go straight to the dashboard
export function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) return <div className="center-screen">Loading your account…</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}