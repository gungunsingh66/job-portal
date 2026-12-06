import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

function JobSeekerRoute({ children }) {
  const userRole = useSelector((state) => state.auth.user?.role);

  if (userRole !== "jobseeker") {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default JobSeekerRoute;
