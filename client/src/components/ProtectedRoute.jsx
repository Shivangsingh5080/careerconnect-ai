import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/auth-context";

// Where each kind of account lands after signing in
export const homeFor = (role) => (role === "admin" ? "/admin" : role === "recruiter" ? "/recruiter" : "/dashboard");

// Pages for one kind of account. Someone with another role is sent to their own home page.
export function ProtectedRoute({ role = "student" }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="center-screen">Loading your account…</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

// Login and register pages: signed-in users go straight to their own dashboard
export function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) return <div className="center-screen">Loading your account…</div>;
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

// For "/" and unknown addresses: signed-in users go home, everyone else to the login page
export function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) return <div className="center-screen">Loading your account…</div>;
  return <Navigate to={user ? homeFor(user.role) : "/login"} replace />;
}