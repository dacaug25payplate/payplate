import { useCallback, useEffect, useState } from "react";
import api from "../../api";
import toastr from "../../Services/toastrService";
import { formatMoney, getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

function CounterDiscountsPage() {
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    minAmount: "",
    discountPercent: "",
    startDateTime: "",
    endDateTime: ""
  });

  const loadDiscounts = useCallback(async () => {
    try {
      const res = await api.get("/api/v1/discounts");
      setDiscounts(res.data);
    } catch {
      toastr.error("Failed to load discounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDiscounts();
  }, [loadDiscounts]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/v1/discounts", {
        minAmount: Number(form.minAmount),
        discountPercent: Number(form.discountPercent),
        startDateTime: form.startDateTime ? new Date(form.startDateTime).toISOString() : null,
        endDateTime: form.endDateTime ? new Date(form.endDateTime).toISOString() : null
      });
      toastr.success("Discount rule added.");
      setForm({ minAmount: "", discountPercent: "", startDateTime: "", endDateTime: "" });
      loadDiscounts();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Invalid discount rule."));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/v1/discounts/${id}`);
      toastr.info("Discount removed.");
      loadDiscounts();
    } catch {
      toastr.error("Failed to delete discount.");
    }
  };

  return (
    <div>
      <PageHeader title="Discounts & Offers" subtitle="Automatically applied when a table finishes its meal." />

      <div className="row g-4">
        <div className="col-12 col-lg-4">
          <form onSubmit={handleAdd} className="pp-card p-4">
            <h2 className="h6 fw-bold mb-3">New Discount Rule</h2>
            <div className="mb-3">
              <label className="form-label small">Minimum Subtotal *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                className="form-control"
                value={form.minAmount}
                onChange={(e) => setForm({ ...form, minAmount: e.target.value })}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label small">Discount (%) *</label>
              <input
                type="number"
                min="1"
                max="99"
                step="0.5"
                className="form-control"
                value={form.discountPercent}
                onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label small">Starts (optional)</label>
              <input
                type="datetime-local"
                className="form-control"
                value={form.startDateTime}
                onChange={(e) => setForm({ ...form, startDateTime: e.target.value })}
              />
            </div>
            <div className="mb-3">
              <label className="form-label small">Ends (optional)</label>
              <input
                type="datetime-local"
                className="form-control"
                value={form.endDateTime}
                onChange={(e) => setForm({ ...form, endDateTime: e.target.value })}
              />
            </div>
            <button type="submit" className="btn pp-btn-primary w-100">Save Discount</button>
          </form>
        </div>

        <div className="col-12 col-lg-8">
          {loading ? (
            <ListSkeleton rows={3} />
          ) : discounts.length === 0 ? (
            <EmptyState icon="bi-percent" title="No discounts configured" />
          ) : (
            <div className="pp-table-wrap shadow-sm">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th>Minimum Spend</th>
                    <th>Discount</th>
                    <th>Schedule</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {discounts.map((d) => (
                    <tr key={d.id}>
                      <td className="fw-semibold pp-tabular">{formatMoney(d.minAmount)}</td>
                      <td className="fw-bold text-success pp-tabular">{d.discountPercent}%</td>
                      <td className="small text-muted">
                        {d.startDateTime ? new Date(d.startDateTime).toLocaleDateString() : "Always"} →{" "}
                        {d.endDateTime ? new Date(d.endDateTime).toLocaleDateString() : "No expiry"}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(d.id)}
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CounterDiscountsPage;
