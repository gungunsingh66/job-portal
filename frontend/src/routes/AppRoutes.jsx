import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import Loader from "../components/Loader";
import Home from "../pages/Home";
import RecruiterRoute from "../components/RecruiterRoute";
import JobSeekerRoute from "../components/JobSeekerRoutes";
import ProtectedRoute from "../components/ProtectedRoute";

const Login = lazy(() => import("../pages/Login"));
const Register = lazy(() => import("../pages/Register"));
const NotFound = lazy(() => import("../pages/NotFound"));
const JobDetails = lazy(() => import("../pages/JobDetails"));
const RecruiterDashboard = lazy(
  () => import("../pages/recruiter/RecruiterDashboard"),
);
const CreateJob = lazy(() => import("../pages/recruiter/CreateJob"));
const EditJob = lazy(() => import("../pages/recruiter/EditJob"));
const JobApplicants = lazy(() => import("../pages/recruiter/JobApplicants"));
const MyApplications = lazy(() => import("../pages/MyApplications"));
const Profile = lazy(() => import("../pages/profile/Profile"));

function AppRoutes() {
  return (
    <Suspense fallback={<Loader message="Loading page..." />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />

          <Route path="/login" element={<Login />} />

          <Route path="/register" element={<Register />} />

          <Route path="/jobs/:id" element={<JobDetails />} />

          <Route
            path="/recruiter/dashboard"
            element={
              <ProtectedRoute>
                <RecruiterRoute>
                  <RecruiterDashboard />
                </RecruiterRoute>
              </ProtectedRoute>
            }
          />

          <Route
            path="/recruiter/create-job"
            element={
              <ProtectedRoute>
                <RecruiterRoute>
                  <CreateJob />
                </RecruiterRoute>
              </ProtectedRoute>
            }
          />

          <Route
            path="/recruiter/edit-job/:id"
            element={
              <ProtectedRoute>
                <RecruiterRoute>
                  <EditJob />
                </RecruiterRoute>
              </ProtectedRoute>
            }
          />

          <Route
            path="/recruiter/jobs/:id/applicants"
            element={
              <ProtectedRoute>
                <RecruiterRoute>
                  <JobApplicants />
                </RecruiterRoute>
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-applications"
            element={
              <ProtectedRoute>
                <JobSeekerRoute>
                  <MyApplications />
                </JobSeekerRoute>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <JobSeekerRoute>
                  <Profile />
                </JobSeekerRoute>
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;
