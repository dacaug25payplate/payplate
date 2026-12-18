import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ROLE_HOME } from "../lib/format";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, token } = useSelector((state) => state.user);

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] || "/login"} replace />;
  }

  return children;
}

export default ProtectedRoute;
