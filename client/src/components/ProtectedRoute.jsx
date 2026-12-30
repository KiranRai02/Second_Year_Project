
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRole }) {
  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  const userData =
    localStorage.getItem("user") ||
    sessionStorage.getItem("user");

  let user = null;

  try {
    user = userData ? JSON.parse(userData) : null;
  } catch {
    user = null;
  }

  // Check authentication
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // Support both a single role and multiple allowed roles
  const allowedRoles = Array.isArray(allowedRole)
    ? allowedRole
    : [allowedRole];

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
