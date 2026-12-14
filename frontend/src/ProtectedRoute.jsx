
import { Navigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";

function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-loading">
        Loading SWADESHI...
      </div>
    );
  }

  // User is not logged in
  if (!user) {
    const loginPath = location.pathname.startsWith("/artisan")
      ? "/artisan/login"
      : "/login";

    return (
      <Navigate
        to={loginPath}
        replace
        state={{ from: location }}
      />
    );
  }

  // User is logged in but does not have the required role
  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <div className="access-denied">
        <h2>Access Denied</h2>
        <p>
          You don't have permission to access this page.
        </p>
        <Link to="/">Return to SWADESHI</Link>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
