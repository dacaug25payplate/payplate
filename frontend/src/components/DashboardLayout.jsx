import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import useLogout from "../pages/Logout";

function DashboardLayout({ roleLabel, homePath, profilePath, navItems = [], liveConnected }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const user = useSelector((state) => state.user.user);
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useLogout();

  const dropdownRef = useRef(null);
  const drawerRef = useRef(null);

  const displayName = user?.fullName || user?.username || "Account";
  const initials = displayName.slice(0, 2).toUpperCase();

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [menuOpen]);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    if (drawerOpen && !drawer.open) drawer.showModal();
    else if (!drawerOpen && drawer.open) drawer.close();
  }, [drawerOpen]);

  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  const handleDrawerBackdrop = (e) => {
    const rect = drawerRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
      setDrawerOpen(false);
    }
  };

  const renderNavList = (onNavigate) => (
    <ul className="pp-sidebar-nav">
      {navItems.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) => `pp-nav-item ${isActive ? "active" : ""}`}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="pp-shell">
      <a href="#pp-main-content" className="pp-skip-link">
        Skip to main content
      </a>

      <header className="pp-header">
        <div className="d-flex align-items-center gap-2 gap-md-3">
          {navItems.length > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-outline-light d-lg-none border-0"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <i className="bi bi-list fs-5" aria-hidden="true" />
            </button>
          )}

          <NavLink to={homePath} className="pp-brand">
            <span className="pp-brand-mark" aria-hidden="true">
              <i className="bi bi-shop-window" />
            </span>
            <span>PayPlate</span>
            {roleLabel && <span className="pp-role-pill d-none d-sm-inline-block">{roleLabel}</span>}
          </NavLink>

          {liveConnected !== undefined && (
            <span
              className="d-none d-md-inline-flex align-items-center gap-1 small px-2 py-1 rounded-pill"
              style={{ background: "rgba(255,255,255,0.08)", fontSize: "0.72rem" }}
              title={liveConnected ? "Real-time updates connected" : "Connecting to live updates..."}
            >
              <span
                className="rounded-circle"
                style={{
                  width: "7px",
                  height: "7px",
                  backgroundColor: liveConnected ? "#22c55e" : "#f59e0b"
                }}
              />
              {liveConnected ? "Live" : "Syncing"}
            </span>
          )}
        </div>

        <div className="position-relative" ref={dropdownRef}>
          <button
            type="button"
            className="pp-avatar-btn"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="pp-avatar-circle" aria-hidden="true">
              {initials}
            </span>
            <span className="small fw-semibold d-none d-sm-inline">{displayName}</span>
            <i className={`bi bi-chevron-${menuOpen ? "up" : "down"} small opacity-75`} aria-hidden="true" />
          </button>

          {menuOpen && (
            <div className="pp-dropdown-menu" role="menu">
              <div className="px-2 py-2 border-bottom mb-1">
                <div className="fw-bold small text-truncate">{displayName}</div>
                <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                  @{user?.username} • {roleLabel}
                </div>
              </div>

              <button
                type="button"
                role="menuitem"
                className="pp-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  navigate(profilePath);
                }}
              >
                <i className="bi bi-person" aria-hidden="true" />
                <span>Account &amp; Password</span>
              </button>

              <hr className="my-1" />

              <button
                type="button"
                role="menuitem"
                className="pp-dropdown-item danger"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
              >
                <i className="bi bi-box-arrow-right" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="pp-body">
        {navItems.length > 0 && (
          <aside className="pp-sidebar d-none d-lg-flex" aria-label="Sidebar navigation">
            <div className="px-3 pt-3 pb-2 border-bottom">
              <div className="text-uppercase text-muted fw-bold" style={{ fontSize: "0.7rem", letterSpacing: "0.06em" }}>
                {roleLabel} Workspace
              </div>
            </div>
            <nav aria-label="Primary">{renderNavList()}</nav>
          </aside>
        )}

        <main id="pp-main-content" className="pp-main" tabIndex={-1}>
          <div className="pp-main-inner">
            <Outlet />
          </div>
        </main>
      </div>

      <dialog
        ref={drawerRef}
        className="pp-drawer-left"
        aria-label={`${roleLabel} navigation`}
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClick={handleDrawerBackdrop}
      >
        <div className="pp-dialog-header">
          <div className="d-flex align-items-center gap-2">
            <span className="pp-brand-mark" aria-hidden="true">
              <i className="bi bi-shop-window" />
            </span>
            <div>
              <div className="fw-bold small">PayPlate</div>
              <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                {roleLabel}
              </div>
            </div>
          </div>
          <button type="button" className="btn-close" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
        </div>
        <nav aria-label="Mobile navigation" className="flex-grow-1 overflow-y-auto">
          {renderNavList(() => setDrawerOpen(false))}
        </nav>
      </dialog>

      <footer className="pp-footer">© 2026 PayPlate • Multi-Restaurant QR Dine-In &amp; POS</footer>
    </div>
  );
}

export default DashboardLayout;
