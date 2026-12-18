import { useCallback, useEffect, useState } from "react";
import api from "../../api";
import toastr from "../../Services/toastrService";
import { getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ModalDialog from "../../components/ModalDialog";

const INITIAL_FORM = {
  name: "",
  slug: "",
  address: "",
  phone: "",
  currencyCode: "INR",
  taxRate: "5.00",
  timezone: "Asia/Kolkata",
  adminUsername: "",
  adminFullName: "",
  adminPassword: "",
  adminMobileNo: ""
};

function PlatformRestaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [managers, setManagers] = useState([]);
  const [newPassword, setNewPassword] = useState("");

  const loadRestaurants = useCallback(async () => {
    try {
      const res = await api.get("/api/v1/platform/restaurants");
      setRestaurants(res.data);
    } catch {
      toastr.error("Failed to load restaurants.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const handleOnboard = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("/api/v1/platform/restaurants", {
        ...form,
        taxRate: Number(form.taxRate || 5)
      });
      toastr.success(
        `Registered "${res.data.restaurant.name}" with manager @${res.data.adminUsername}!`
      );
      setShowCreate(false);
      setForm(INITIAL_FORM);
      loadRestaurants();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to register restaurant."));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (r) => {
    const nextStatus = r.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await api.patch(`/api/v1/platform/restaurants/${r.id}/status`, { status: nextStatus });
      toastr.success(`${r.name} marked ${nextStatus}.`);
      loadRestaurants();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Status update failed."));
    }
  };

  const openManagers = async (r) => {
    setResetTarget(r);
    setNewPassword("");
    try {
      const res = await api.get(`/api/v1/platform/users/restaurant/${r.id}/managers`);
      setManagers(res.data);
    } catch {
      setManagers([]);
    }
  };

  const resetManagerPassword = async (managerId) => {
    if (newPassword.length < 6) return toastr.warning("Password must be at least 6 characters.");
    try {
      await api.patch(`/api/v1/platform/users/${managerId}/reset-password`, { newPassword });
      toastr.success("Manager password updated.");
      setResetTarget(null);
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to reset password."));
    }
  };

  const activeCount = restaurants.filter((r) => r.status === "ACTIVE").length;

  return (
    <div>
      <PageHeader
        title="Platform Restaurants"
        subtitle="Onboard partner restaurants and provision their first Counter Manager account."
        actions={
          <button type="button" className="btn pp-btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Add Restaurant
          </button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4">
          <div className="pp-card p-3">
            <div className="small text-muted">Total Restaurants</div>
            <div className="h4 fw-bold mb-0 pp-tabular">{restaurants.length}</div>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="pp-card p-3">
            <div className="small text-muted">Active Tenants</div>
            <div className="h4 fw-bold text-success mb-0 pp-tabular">{activeCount}</div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="pp-card p-3">
            <div className="small text-muted">Suspended</div>
            <div className="h4 fw-bold text-danger mb-0 pp-tabular">{restaurants.length - activeCount}</div>
          </div>
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : restaurants.length === 0 ? (
        <EmptyState
          icon="bi-buildings"
          title="No restaurants registered yet"
          description="Register your first restaurant and create its initial Counter Manager login."
          action={
            <button type="button" className="btn pp-btn-primary btn-sm" onClick={() => setShowCreate(true)}>
              Register First Restaurant
            </button>
          }
        />
      ) : (
        <div className="pp-table-wrap shadow-sm">
          <table className="pp-table">
            <thead>
              <tr>
                <th scope="col">Restaurant</th>
                <th scope="col">Slug</th>
                <th scope="col">Tax &amp; Currency</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {restaurants.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="fw-bold">{r.name}</div>
                    <div className="small text-muted">{r.address || r.phone || "—"}</div>
                  </td>
                  <td>
                    <code>{r.slug}</code>
                  </td>
                  <td className="pp-tabular">
                    {r.taxRate}% • {r.currencyCode}
                  </td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => openManagers(r)}
                      >
                        Managers
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${r.status === "ACTIVE" ? "btn-outline-danger" : "btn-outline-success"}`}
                        onClick={() => toggleStatus(r)}
                      >
                        {r.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ModalDialog
        open={showCreate}
        onClose={() => !saving && setShowCreate(false)}
        title="Register New Restaurant"
        subtitle="Creates the restaurant workspace, default tables, and first Counter Manager login."
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </button>
            <button type="submit" form="onboard-form" className="btn pp-btn-primary" disabled={saving}>
              {saving ? "Provisioning..." : "Register Restaurant"}
            </button>
          </>
        }
      >
        <form id="onboard-form" onSubmit={handleOnboard} className="row g-3">
          <div className="col-md-7">
            <label className="form-label">Restaurant Name *</label>
            <input
              className="form-control"
              placeholder="e.g. Spice Garden"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                const autoSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                setForm((p) => ({ ...p, name, slug: p.slug || autoSlug }));
              }}
              required
            />
          </div>
          <div className="col-md-5">
            <label className="form-label">Unique Slug *</label>
            <input
              className="form-control"
              placeholder="spice-garden"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Phone</label>
            <input
              className="form-control"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Currency</label>
            <input
              className="form-control"
              maxLength={3}
              value={form.currencyCode}
              onChange={(e) => setForm({ ...form, currencyCode: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Tax (%)</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
            />
          </div>
          <div className="col-12">
            <label className="form-label">Address</label>
            <input
              className="form-control"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="col-12 pt-2 border-top">
            <div className="fw-bold small text-uppercase text-muted">First Counter Manager Credentials</div>
          </div>

          <div className="col-md-6">
            <label className="form-label">Manager Full Name *</label>
            <input
              className="form-control"
              value={form.adminFullName}
              onChange={(e) => setForm({ ...form, adminFullName: e.target.value })}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Manager Username *</label>
            <input
              className="form-control"
              value={form.adminUsername}
              onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Initial Password *</label>
            <input
              type="password"
              minLength={6}
              className="form-control"
              value={form.adminPassword}
              onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Manager Mobile</label>
            <input
              className="form-control"
              value={form.adminMobileNo}
              onChange={(e) => setForm({ ...form, adminMobileNo: e.target.value })}
            />
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={resetTarget ? `${resetTarget.name} — Managers` : ""}
        size="sm"
      >
        {managers.length === 0 ? (
          <div className="text-muted small">No managers found.</div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {managers.map((m) => (
              <div key={m.id} className="pp-card p-3">
                <div className="fw-bold">{m.fullName}</div>
                <div className="small text-muted mb-2">@{m.username}</div>
                <div className="input-group input-group-sm">
                  <input
                    type="password"
                    className="form-control"
                    placeholder="New password (min 6 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn pp-btn-primary"
                    onClick={() => resetManagerPassword(m.id)}
                  >
                    Reset
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export default PlatformRestaurants;
