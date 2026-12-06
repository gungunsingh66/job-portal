import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

function RecruiterRoute({ children }) {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const userRole = useSelector((state) => state.auth.user?.role);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (userRole !== "recruiter") {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default RecruiterRoute;
