import { useCallback, useEffect, useState } from "react";
import api from "../../api";
import toastr from "../../Services/toastrService";
import { getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

const INITIAL_STAFF = {
  username: "",
  fullName: "",
  password: "",
  mobileNo: "",
  role: "WAITER",
  kitchenStationId: ""
};

function CounterStaffPage() {
  const [staff, setStaff] = useState([]);
  const [stations, setStations] = useState([]);
  const [staffForm, setStaffForm] = useState(INITIAL_STAFF);
  const [newStation, setNewStation] = useState("");
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [sRes, stRes] = await Promise.all([
        api.get("/api/v1/staff"),
        api.get("/api/v1/restaurant/stations")
      ]);
      setStaff(sRes.data);
      setStations(stRes.data);
    } catch {
      toastr.error("Failed to load staff & kitchens.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addStation = async (e) => {
    e.preventDefault();
    if (!newStation.trim()) return;
    try {
      await api.post("/api/v1/restaurant/manage/stations", { name: newStation.trim() });
      setNewStation("");
      toastr.success("Kitchen station created.");
      loadAll();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to create kitchen station."));
    }
  };

  const deleteStation = async (id) => {
    try {
      await api.delete(`/api/v1/restaurant/manage/stations/${id}`);
      loadAll();
    } catch {
      toastr.error("Failed to remove station.");
    }
  };

  const createStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/v1/staff", {
        ...staffForm,
        kitchenStationId:
          staffForm.role === "KOT_KITCHEN" && staffForm.kitchenStationId
            ? staffForm.kitchenStationId
            : null
      });
      toastr.success(`Added @${staffForm.username}.`);
      setStaffForm(INITIAL_STAFF);
      loadAll();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to create staff account."));
    }
  };

  const toggleActive = async (member) => {
    try {
      await api.patch(`/api/v1/staff/${member.id}/status`, { active: !member.active });
      loadAll();
    } catch {
      toastr.error("Status update failed.");
    }
  };

  const deleteStaff = async (id) => {
    try {
      await api.delete(`/api/v1/staff/${id}`);
      toastr.info("Staff removed.");
      loadAll();
    } catch {
      toastr.error("Delete failed.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Staff & Kitchen Stations"
        subtitle="Configure your kitchen counters and register Waiter and KOT Kitchen logins."
      />

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="pp-card p-3 mb-4">
            <h2 className="h6 fw-bold mb-3">Kitchen Stations</h2>
            <form onSubmit={addStation} className="input-group input-group-sm mb-3">
              <input
                className="form-control"
                placeholder="e.g. Tandoor, Bar, Dessert Counter"
                value={newStation}
                onChange={(e) => setNewStation(e.target.value)}
              />
              <button type="submit" className="btn pp-btn-primary">+ Add</button>
            </form>
            <div className="d-flex flex-wrap gap-2">
              {stations.map((s) => (
                <span key={s.id} className="pp-badge pp-badge-prep d-inline-flex align-items-center gap-2">
                  {s.name}
                  <button
                    type="button"
                    className="btn-close"
                    style={{ fontSize: "0.55rem" }}
                    aria-label={`Remove ${s.name}`}
                    onClick={() => deleteStation(s.id)}
                  />
                </span>
              ))}
            </div>
          </div>

          <form onSubmit={createStaff} className="pp-card p-3">
            <h2 className="h6 fw-bold mb-3">Register Waiter / Kitchen Staff</h2>
            <div className="row g-2">
              <div className="col-md-6">
                <label className="form-label small">Role *</label>
                <select
                  className="form-select form-select-sm"
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                >
                  <option value="WAITER">Waiter</option>
                  <option value="KOT_KITCHEN">KOT Kitchen</option>
                </select>
              </div>
              {staffForm.role === "KOT_KITCHEN" && (
                <div className="col-md-6">
                  <label className="form-label small">Kitchen Station</label>
                  <select
                    className="form-select form-select-sm"
                    value={staffForm.kitchenStationId}
                    onChange={(e) => setStaffForm({ ...staffForm, kitchenStationId: e.target.value })}
                  >
                    <option value="">All Stations</option>
                    {stations.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="col-md-6">
                <label className="form-label small">Full Name *</label>
                <input
                  className="form-control form-control-sm"
                  value={staffForm.fullName}
                  onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small">Username *</label>
                <input
                  className="form-control form-control-sm"
                  value={staffForm.username}
                  onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small">Password *</label>
                <input
                  type="password"
                  minLength={6}
                  className="form-control form-control-sm"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small">Mobile</label>
                <input
                  className="form-control form-control-sm"
                  value={staffForm.mobileNo}
                  onChange={(e) => setStaffForm({ ...staffForm, mobileNo: e.target.value })}
                />
              </div>
              <div className="col-12 mt-2">
                <button type="submit" className="btn btn-sm pp-btn-primary w-100">
                  Register Staff Account
                </button>
              </div>
            </div>
          </form>
        </div>

        <div className="col-12 col-lg-7">
          {loading ? (
            <ListSkeleton rows={4} />
          ) : staff.length === 0 ? (
            <EmptyState
              icon="bi-people"
              title="No staff accounts yet"
              description="Register your waiters and kitchen displays on the left."
            />
          ) : (
            <div className="pp-table-wrap shadow-sm">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Role / Station</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((m) => {
                    const st = stations.find((s) => s.id === m.kitchenStationId);
                    return (
                      <tr key={m.id}>
                        <td>
                          <div className="fw-bold">{m.fullName}</div>
                          <div className="small text-muted">@{m.username}</div>
                        </td>
                        <td>
                          <span className="pp-badge pp-badge-prep">{m.role}</span>
                          {st && <div className="small text-muted mt-1">{st.name}</div>}
                        </td>
                        <td>
                          <StatusBadge status={m.active ? "ACTIVE" : "SUSPENDED"} />
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => toggleActive(m)}
                            >
                              {m.active ? "Suspend" : "Activate"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              aria-label={`Delete ${m.username}`}
                              onClick={() => deleteStaff(m.id)}
                            >
                              <i className="bi bi-trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CounterStaffPage;
