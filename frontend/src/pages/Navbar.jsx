import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import { ROLE_HOME } from "../lib/format";

function Navbar() {
  const { user, token } = useSelector((state) => state.user);
  const dashboardPath = token && user?.role ? ROLE_HOME[user.role] : null;

  return (
    <header className="pp-header">
      <NavLink className="pp-brand" to={dashboardPath || "/"}>
        <span className="pp-brand-mark" aria-hidden="true">
          <i className="bi bi-shop-window" />
        </span>
        <span>PayPlate</span>
      </NavLink>

      <nav aria-label="Main navigation" className="d-flex align-items-center gap-2">
        {dashboardPath && (
          <NavLink className="pp-header-nav-link active" to={dashboardPath}>
            <i className="bi bi-arrow-left" aria-hidden="true" />
            <span>Open Workspace</span>
          </NavLink>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
