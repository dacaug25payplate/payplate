import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";

const ROLE_HOME = {
  Admin: "/admin",
  User: "/user",
  Waiter: "/waiter",
  Cook: "/cook"
};

function Navbar() {
  const { user, token } = useSelector((state) => state.user);
  const roleName = user?.role?.rolename;
  const dashboardPath = token && roleName ? ROLE_HOME[roleName] : null;

  return (
    <header className="pp-header">
      <NavLink className="pp-brand" to={dashboardPath || "/"}>
        <span className="pp-brand-mark" aria-hidden="true">
          <i className="bi bi-shop-window" />
        </span>
        <span>PayPlate</span>
      </NavLink>

      <nav aria-label="Authentication navigation" className="d-flex align-items-center gap-2">
        {dashboardPath ? (
          <NavLink className="pp-header-nav-link active" to={dashboardPath}>
            <i className="bi bi-arrow-left" aria-hidden="true" />
            <span>Back to {roleName} Portal</span>
          </NavLink>
        ) : (
          <>
            <NavLink
              className={({ isActive }) => `pp-header-nav-link ${isActive ? "active" : ""}`}
              to="/login"
            >
              Sign In
            </NavLink>
            <NavLink
              className={({ isActive }) => `pp-header-nav-link ${isActive ? "active" : ""}`}
              to="/register"
            >
              Create Account
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
