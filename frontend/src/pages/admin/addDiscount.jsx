import { useEffect, useState } from "react";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ConfirmDialog from "../../components/ConfirmDialog";

function AddDiscount() {
  const [minAmt, setMinAmt] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [endDateTime, setEndDateTime] = useState("");
  const [discounts, setDiscounts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const API_URL = "/api/discounts";

  const fetchDiscounts = async () => {
    try {
      const res = await api.get(API_URL);
      setDiscounts(res.data);
    } catch {
      toastr.error("Failed to load discounts.");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const validateForm = () => {
    if (!minAmt || Number(minAmt) <= 0) {
      return "Minimum bill amount must be greater than 0.";
    }
    if (!discountPercent || Number(discountPercent) < 1 || Number(discountPercent) > 99) {
      return "Discount percentage must be between 1% and 99%.";
    }
    if (startDateTime && endDateTime && new Date(startDateTime) > new Date(endDateTime)) {
      return "Start date cannot be after end date.";
    }
    return "";
  };

  const submitDiscount = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setLoading(true);

    const data = {
      minAmt: Number(minAmt),
      discount1: Number(discountPercent),
      startdatetime: startDateTime || null,
      enddatetime: endDateTime || null
    };

    try {
      await api.post(API_URL, data);
      toastr.success("Discount rule added successfully.");
      setMinAmt("");
      setDiscountPercent("");
      setStartDateTime("");
      setEndDateTime("");
      fetchDiscounts();
    } catch {
      toastr.error("Failed to add discount rule.");
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`${API_URL}/${deleteTarget.discountid}`);
      toastr.success(`Discount #${deleteTarget.discountid} removed.`);
      setDeleteTarget(null);
      fetchDiscounts();
    } catch {
      toastr.error("Failed to delete discount.");
    } finally {
      setDeleting(false);
    }
  };

  const getDiscountStatus = (d) => {
    const now = Date.now();
    const start = d.startdatetime ? new Date(d.startdatetime).getTime() : null;
    const end = d.enddatetime ? new Date(d.enddatetime).getTime() : null;
    if (end && now > end) return { cls: "pp-badge-neutral", label: "Expired" };
    if (start && now < start) return { cls: "pp-badge-pending", label: "Scheduled" };
    return { cls: "pp-badge-ready", label: "Active" };
  };

  return (
    <div>
      <PageHeader
        title="Discounts & Promotions"
        subtitle="Configure minimum-spend percentage discounts automatically applied at billing."
      />

      <div className="row g-4 align-items-start">
        {/* CREATE FORM */}
        <div className="col-12 col-lg-4">
          <form onSubmit={submitDiscount} className="pp-card p-4 shadow-sm" noValidate>
            <h2 className="h6 fw-bold mb-3">Create Discount Rule</h2>

            {error && (
              <div className="alert alert-danger py-2 small" role="alert">
                {error}
              </div>
            )}

            <div className="mb-3">
              <label htmlFor="disc-min-amt" className="form-label">
                Minimum Bill Amount (₹) <span className="text-danger">*</span>
              </label>
              <div className="input-group">
                <span className="input-group-text">₹</span>
                <input
                  id="disc-min-amt"
                  type="number"
                  className="form-control"
                  placeholder="e.g., 500"
                  value={minAmt}
                  min="1"
                  onChange={(e) => {
                    setMinAmt(e.target.value);
                    setError("");
                  }}
                />
              </div>
            </div>

            <div className="mb-3">
              <label htmlFor="disc-percent" className="form-label">
                Discount Percentage (%) <span className="text-danger">*</span>
              </label>
              <div className="input-group">
                <input
                  id="disc-percent"
                  type="number"
                  className="form-control"
                  value={discountPercent}
                  min="1"
                  max="99"
                  placeholder="1–99"
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.length <= 2) {
                      setDiscountPercent(value);
                      setError("");
                    }
                  }}
                />
                <span className="input-group-text">%</span>
              </div>
            </div>

            <div className="mb-3">
              <label htmlFor="disc-start" className="form-label">
                Start Date &amp; Time <span className="text-muted fw-normal">(optional)</span>
              </label>
              <input
                id="disc-start"
                type="datetime-local"
                className="form-control"
                value={startDateTime}
                onChange={(e) => {
                  setStartDateTime(e.target.value);
                  setError("");
                }}
              />
            </div>

            <div className="mb-4">
              <label htmlFor="disc-end" className="form-label">
                End Date &amp; Time <span className="text-muted fw-normal">(optional)</span>
              </label>
              <input
                id="disc-end"
                type="datetime-local"
                className="form-control"
                value={endDateTime}
                onChange={(e) => {
                  setEndDateTime(e.target.value);
                  setError("");
                }}
              />
            </div>

            <button
              type="submit"
              className="btn pp-btn-primary w-100"
              disabled={loading}
            >
              {loading ? "Saving..." : "Add Discount Rule"}
            </button>
          </form>
        </div>

        {/* EXISTING DISCOUNTS TABLE */}
        <div className="col-12 col-lg-8">
          {fetching ? (
            <ListSkeleton rows={3} />
          ) : discounts.length === 0 ? (
            <EmptyState
              icon="bi-percent"
              title="No active discount rules"
              description="Create a discount rule on the left to reward larger customer orders."
            />
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Configured discounts"
              className="pp-table-wrap shadow-sm"
            >
              <table className="pp-table">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Min Bill</th>
                    <th scope="col">Discount</th>
                    <th scope="col">Status</th>
                    <th scope="col">Window</th>
                    <th scope="col" className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {discounts.map((d) => {
                    const status = getDiscountStatus(d);
                    return (
                      <tr key={d.discountid}>
                        <td className="pp-tabular text-muted">#{d.discountid}</td>
                        <td className="fw-semibold pp-tabular">₹{Number(d.minAmt).toFixed(2)}</td>
                        <td className="fw-bold text-success pp-tabular">{d.discount1}%</td>
                        <td>
                          <span className={`pp-badge ${status.cls}`}>{status.label}</span>
                        </td>
                        <td className="small text-secondary">
                          <div>
                            {d.startdatetime ? new Date(d.startdatetime).toLocaleString() : "Immediate"}
                          </div>
                          <div className="text-muted">
                            → {d.enddatetime ? new Date(d.enddatetime).toLocaleString() : "No expiry"}
                          </div>
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            aria-label={`Delete discount #${d.discountid}`}
                            onClick={() => setDeleteTarget(d)}
                          >
                            <i className="bi bi-trash" aria-hidden="true" />
                          </button>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Discount Rule"
        message={
          deleteTarget
            ? `Remove the ${deleteTarget.discount1}% discount on orders over ₹${deleteTarget.minAmt}?`
            : ""
        }
        confirmLabel="Delete Discount"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default AddDiscount;
