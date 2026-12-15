import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ConfirmDialog from "../../components/ConfirmDialog";

function StaffList() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const navigate = useNavigate();

  const loadStaff = () => {
    setLoading(true);
    api
      .get("/api/user/getstaff")
      .then((res) => setStaff(res.data))
      .catch(() => toastr.error("Failed to load staff directory."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/user/deleteStaff/${deleteTarget.userid}`);
      toastr.success(`Removed ${deleteTarget.username} from staff.`);
      setDeleteTarget(null);
      loadStaff();
    } catch {
      toastr.error("Failed to delete staff member.");
    } finally {
      setDeleting(false);
    }
  };

  const roles = [...new Set(staff.map((s) => s.role?.rolename).filter(Boolean))];

  const filteredStaff = staff.filter((user) => {
    const q = searchText.trim().toLowerCase();
    const matchesSearch =
      !q ||
      user.username?.toLowerCase().includes(q) ||
      user.mobileno?.includes(q) ||
      user.address?.toLowerCase().includes(q);
    const matchesRole = roleFilter === "ALL" || user.role?.rolename === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div>
      <PageHeader
        title="Staff Directory"
        subtitle="Manage kitchen cooks, waitstaff, and active team accounts."
        actions={
          <button
            type="button"
            className="btn pp-btn-primary btn-sm"
            onClick={() => navigate("/admin/addStaff")}
          >
            <i className="bi bi-person-plus me-1" aria-hidden="true" />
            Add Staff
          </button>
        }
      />

      {/* Search & Role Filter */}
      <div className="pp-card p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-6">
            <label htmlFor="staff-search" className="visually-hidden">
              Search staff
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-search" aria-hidden="true" />
              </span>
              <input
                id="staff-search"
                type="search"
                className="form-control border-start-0"
                placeholder="Search by username, mobile, or address..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>
          </div>

          <div className="col-12 col-md-6 d-flex flex-wrap gap-2 justify-content-md-end">
            <button
              type="button"
              className={`pp-chip ${roleFilter === "ALL" ? "active" : ""}`}
              onClick={() => setRoleFilter("ALL")}
            >
              All ({staff.length})
            </button>
            {roles.map((r) => (
              <button
                key={r}
                type="button"
                className={`pp-chip ${roleFilter === r ? "active" : ""}`}
                onClick={() => setRoleFilter(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          icon="bi-people"
          title="No staff members found"
          description={
            staff.length === 0
              ? "Add your first cook or waiter to get started."
              : "No staff members match your current search or role filter."
          }
          action={
            staff.length === 0 ? (
              <button
                type="button"
                className="btn pp-btn-primary btn-sm"
                onClick={() => navigate("/admin/addStaff")}
              >
                Register Staff
              </button>
            ) : null
          }
        />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Staff members table"
          className="pp-table-wrap shadow-sm"
        >
          <table className="pp-table">
            <thead>
              <tr>
                <th scope="col">Username</th>
                <th scope="col">Role</th>
                <th scope="col">Mobile</th>
                <th scope="col">Address</th>
                <th scope="col" className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.map((user) => (
                <tr key={user.userid}>
                  <th scope="row" className="fw-semibold">
                    {user.username}
                  </th>
                  <td>
                    <span className="pp-badge pp-badge-prep">
                      {user.role?.rolename || "Staff"}
                    </span>
                  </td>
                  <td className="pp-tabular">{user.mobileno}</td>
                  <td className="text-secondary">{user.address}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      aria-label={`Remove ${user.username}`}
                      onClick={() => setDeleteTarget(user)}
                    >
                      <i className="bi bi-trash me-1" aria-hidden="true" />
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Staff Member"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.username}" (${deleteTarget.role?.rolename || "Staff"})?`
            : ""
        }
        confirmLabel="Remove Staff"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default StaffList;
