import { BrowserRouter, Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthProvider";
import { GuestRoute, HomeRedirect, ProtectedRoute } from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import RecruiterLayout from "./components/RecruiterLayout";
import ComingSoon from "./pages/ComingSoon";
import RecruiterOverview from "./pages/recruiter/RecruiterOverview";
import Company from "./pages/recruiter/Company";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Overview from "./pages/Overview";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import FindJobs from "./pages/FindJobs";
import RecommendedJobs from "./pages/RecommendedJobs";
import SavedJobs from "./pages/SavedJobs";
import MyApplications from "./pages/MyApplications";
import ResumeAnalyzer from "./pages/ResumeAnalyzer";
import JobForm from "./pages/recruiter/JobForm";
import MyJobs from "./pages/recruiter/MyJobs";
import Applicants from "./pages/recruiter/Applicants";
import ApplicantDetail from "./pages/recruiter/ApplicantDetail";
import AdminLayout from "./components/AdminLayout";
import AdminOverview from "./pages/admin/AdminOverview";
import Users from "./pages/admin/Users";
import UserDetail from "./pages/admin/UserDetail";
import AdminJobs from "./pages/admin/AdminJobs";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute role="student" />}>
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

          <Route element={<ProtectedRoute role="recruiter" />}>
            <Route path="/recruiter" element={<RecruiterLayout />}>
              <Route index element={<RecruiterOverview />} />
              <Route path="company" element={<Company />} />
              <Route path="jobs/new" element={<JobForm />} />
              <Route path="jobs/:id/edit" element={<JobForm />} />
              <Route path="jobs" element={<MyJobs />} />
              <Route path="applicants" element={<Applicants />} />
              <Route path="applicants/:id" element={<ApplicantDetail />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<Users />} />
              <Route path="users/:id" element={<UserDetail />} />
              <Route path="jobs" element={<AdminJobs />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}