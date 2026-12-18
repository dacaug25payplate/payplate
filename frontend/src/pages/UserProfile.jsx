import { useState } from "react";
import { useSelector } from "react-redux";
import api from "../api";
import toastr from "../Services/toastrService";
import PageHeader from "../components/PageHeader";
import { getErrorMessage } from "../lib/format";

function UserProfile() {
  const user = useSelector((state) => state.user.user);
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [saving, setSaving] = useState(false);

  if (!user) return null;
  const initials = (user.fullName || user.username || "U").slice(0, 2).toUpperCase();

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (form.newPassword.length < 6) {
      toastr.warning("New password must be at least 6 characters.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/v1/auth/change-password", form);
      toastr.success("Password updated successfully.");
      setForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to update password."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Account & Password" subtitle="View your workspace assignment and update credentials." />

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="pp-card p-4 h-100">
            <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
              <div
                className="pp-avatar-circle flex-shrink-0"
                style={{ width: "56px", height: "56px", fontSize: "1.2rem" }}
                aria-hidden="true"
              >
                {initials}
              </div>
              <div>
                <h2 className="h5 fw-bold mb-1">{user.fullName || user.username}</h2>
                <span className="pp-badge pp-badge-ready">{user.role}</span>
              </div>
            </div>

            <dl className="row mb-0 g-2 small">
              <dt className="col-5 text-muted">Username</dt>
              <dd className="col-7 mb-1 fw-medium">@{user.username}</dd>
              <dt className="col-5 text-muted">Mobile</dt>
              <dd className="col-7 mb-1 pp-tabular">{user.mobileNo || "—"}</dd>
              <dt className="col-5 text-muted">Restaurant ID</dt>
              <dd className="col-7 mb-0 text-truncate pp-tabular">{user.restaurantId || "Platform Global"}</dd>
            </dl>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <form onSubmit={handlePasswordChange} className="pp-card p-4">
            <h2 className="h6 fw-bold mb-3">Change Password</h2>
            <div className="mb-3">
              <label htmlFor="cur-pass" className="form-label">Current Password</label>
              <input
                id="cur-pass"
                type="password"
                className="form-control"
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="new-pass" className="form-label">New Password</label>
              <input
                id="new-pass"
                type="password"
                minLength={6}
                className="form-control"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn pp-btn-primary" disabled={saving}>
              {saving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default UserProfile;
