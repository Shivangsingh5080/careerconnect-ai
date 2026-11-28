import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthProvider";
import { GuestRoute, ProtectedRoute } from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Overview from "./pages/Overview";
import ComingSoon from "./pages/ComingSoon";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import FindJobs from "./pages/FindJobs";
import RecommendedJobs from "./pages/RecommendedJobs";
import SavedJobs from "./pages/SavedJobs";
import MyApplications from "./pages/MyApplications";
import ResumeAnalyzer from "./pages/ResumeAnalyzer";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<Overview />} />
              <Route path="profile" element={<Profile />} />
              <Route path="jobs" element={<FindJobs />} />
              <Route path="recommended" element={<RecommendedJobs />} />
              <Route path="saved" element={<SavedJobs />} />
              <Route path="applications" element={<MyApplications />} />
              <Route path="resume-analyzer" element={<ResumeAnalyzer />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}