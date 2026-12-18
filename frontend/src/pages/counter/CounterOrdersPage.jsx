import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import api from "../../api";
import toastr from "../../Services/toastrService";
import { useKotStream } from "../../hooks/useKotStream";
import { elapsedMinutes, formatMoney, getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ModalDialog from "../../components/ModalDialog";

function CounterOrdersPage() {
  const token = useSelector((s) => s.user.token);
  const [board, setBoard] = useState({ restaurant: null, tables: [] });
  const [kots, setKots] = useState([]);
  const [overview, setOverview] = useState({
    todayPaidRevenue: 0,
    counterPendingCount: 0,
    unpaidCount: 0,
    bills: []
  });
  const [loading, setLoading] = useState(true);
  const [settleMethod, setSettleMethod] = useState("CASH");
  const [voidTarget, setVoidTarget] = useState(null);
  const [voidReason, setVoidReason] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [boardRes, kotsRes, billRes] = await Promise.all([
        api.get("/api/v1/tables/board"),
        api.get("/api/v1/kots/kitchen"),
        api.get("/api/v1/billing/counter/overview")
      ]);
      setBoard(boardRes.data);
      setKots(kotsRes.data);
      setOverview(billRes.data);
    } catch {
      console.error("Counter load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const id = setInterval(loadAll, 5000);
    return () => clearInterval(id);
  }, [loadAll]);

  useKotStream(token, loadAll);

  const generateBillForSession = async (sessionId) => {
    try {
      await api.post(`/api/v1/billing/sessions/${sessionId}/finish`);
      toastr.success("Consolidated bill generated.");
      loadAll();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to generate bill."));
    }
  };

  const settleBill = async (sessionId) => {
    try {
      await api.post(`/api/v1/billing/sessions/${sessionId}/settle-counter`, { method: settleMethod });
      toastr.success("Payment collected and table released!");
      loadAll();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Settlement failed."));
    }
  };

  const voidKot = async (e) => {
    e.preventDefault();
    if (!voidTarget) return;
    try {
      await api.patch(`/api/v1/kots/${voidTarget.id}/status`, {
        status: "VOIDED",
        reason: voidReason || "Voided at counter"
      });
      toastr.info(`KOT #${voidTarget.kotNumber} voided.`);
      setVoidTarget(null);
      setVoidReason("");
      loadAll();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Unable to void KOT."));
    }
  };

  const currency = board.restaurant?.currencyCode || "INR";
  const pendingBills = overview.bills.filter((b) => b.paymentStatus !== "PAID");
  const activeSessions = board.tables.filter((t) => t.activeSession);

  return (
    <div>
      <PageHeader
        title="Counter Orders & Billing"
        subtitle="Track all table KOTs, collect Pay-at-Counter settlements, and monitor daily revenue."
        actions={
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={loadAll}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Active Tables</div>
            <div className="h4 fw-bold mb-0 pp-tabular">{activeSessions.length}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Pay at Counter Alerts</div>
            <div className="h4 fw-bold text-warning-emphasis mb-0 pp-tabular">
              {overview.counterPendingCount}
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Open Unpaid Bills</div>
            <div className="h4 fw-bold mb-0 pp-tabular">{overview.unpaidCount}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Today&apos;s Revenue</div>
            <div className="h4 fw-bold text-success mb-0 pp-tabular">
              {formatMoney(overview.todayPaidRevenue, currency)}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : (
        <div className="row g-4">
          {/* BILL SETTLEMENT QUEUE */}
          <div className="col-12 col-lg-5">
            <div className="pp-card p-3 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h6 fw-bold mb-0">Counter Settlement Queue</h2>
                <select
                  className="form-select form-select-sm"
                  style={{ width: "auto" }}
                  aria-label="Counter collection method"
                  value={settleMethod}
                  onChange={(e) => setSettleMethod(e.target.value)}
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">Card</option>
                </select>
              </div>

              {pendingBills.length === 0 ? (
                <div className="small text-muted py-3 text-center">No pending bills awaiting counter collection.</div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {pendingBills.map((b) => (
                    <div
                      key={b.id}
                      className={`p-3 rounded border ${
                        b.paymentStatus === "COUNTER_PENDING" ? "border-warning bg-warning-subtle" : "bg-light"
                      }`}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-bold">
                          Table {b.tableCode} • {b.billNumber}
                        </span>
                        <StatusBadge status={b.paymentStatus} />
                      </div>
                      <div className="d-flex justify-content-between align-items-center mt-2">
                        <span className="h6 fw-bold text-success mb-0 pp-tabular">
                          {formatMoney(b.netAmount, currency)}
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-success"
                          onClick={() => settleBill(b.tableSessionId)}
                        >
                          Collect {settleMethod} &amp; Close
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ACTIVE TABLES */}
            <div className="pp-card p-3">
              <h2 className="h6 fw-bold mb-3">Active Table Sessions ({activeSessions.length})</h2>
              {activeSessions.length === 0 ? (
                <div className="small text-muted text-center py-3">All tables are currently free.</div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {activeSessions.map((t) => {
                    const hasBill = overview.bills.some((b) => b.tableSessionId === t.activeSession.id);
                    return (
                      <div key={t.id} className="d-flex justify-content-between align-items-center p-2 border rounded">
                        <div>
                          <div className="fw-bold small">
                            Table {t.tableCode} ({t.activeSession.sessionCode})
                          </div>
                          <StatusBadge status={t.status} />
                        </div>
                        {!hasBill && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => generateBillForSession(t.activeSession.id)}
                          >
                            Generate Bill
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* LIVE KOT TRACKER */}
          <div className="col-12 col-lg-7">
            <div className="pp-card p-3">
              <h2 className="h6 fw-bold mb-3">Live KOT Pipeline ({kots.length})</h2>
              {kots.length === 0 ? (
                <EmptyState icon="bi-fire" title="No KOT batches yet" />
              ) : (
                <div className="pp-table-wrap">
                  <table className="pp-table">
                    <thead>
                      <tr>
                        <th>Table / KOT</th>
                        <th>Items</th>
                        <th>Status</th>
                        <th>Total</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kots.slice(0, 30).map((k) => (
                        <tr key={k.id}>
                          <td>
                            <div className="fw-bold">
                              {k.tableCode} • #{k.kotNumber}
                            </div>
                            <div className="small text-muted">{elapsedMinutes(k.createdAt)}m ago</div>
                          </td>
                          <td className="small">
                            {k.items.map((i) => `${i.quantity}× ${i.menuName}`).join(", ")}
                          </td>
                          <td>
                            <StatusBadge status={k.status} />
                          </td>
                          <td className="fw-semibold pp-tabular">{formatMoney(k.subtotalAmount, currency)}</td>
                          <td className="text-end">
                            {k.status !== "VOIDED" && k.status !== "DELIVERED" && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => setVoidTarget(k)}
                              >
                                Void
                              </button>
                            )}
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
      )}

      <ModalDialog
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        title={voidTarget ? `Void Table ${voidTarget.tableCode} KOT #${voidTarget.kotNumber}` : ""}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setVoidTarget(null)}>
              Cancel
            </button>
            <button type="submit" form="void-kot-form" className="btn btn-danger">
              Confirm Void
            </button>
          </>
        }
      >
        <form id="void-kot-form" onSubmit={voidKot}>
          <label className="form-label">Void Reason</label>
          <input
            className="form-control"
            placeholder="e.g. Guest cancelled before cooking"
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            required
          />
        </form>
      </ModalDialog>
    </div>
  );
}

export default CounterOrdersPage;
