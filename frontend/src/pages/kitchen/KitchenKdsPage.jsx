import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import api from "../../api";
import toastr from "../../Services/toastrService";
import { useKotStream } from "../../hooks/useKotStream";
import { elapsedMinutes, getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

function KitchenKdsPage() {
  const { token, user } = useSelector((s) => s.user);
  const [kots, setKots] = useState([]);
  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState(user?.kitchenStationId || "");
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadKots = useCallback(async () => {
    try {
      const res = await api.get("/api/v1/kots/kitchen", {
        params: stationId ? { stationId } : {}
      });
      setKots(
        res.data
          .filter((k) => k.status === "PENDING" || k.status === "IN_PREPARATION")
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      );
    } catch {
      console.error("Failed to fetch kitchen KOTs");
    } finally {
      setLoading(false);
    }
  }, [stationId]);

  useEffect(() => {
    api.get("/api/v1/restaurant/stations").then((r) => setStations(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    loadKots();
  }, [loadKots]);

  useKotStream(token, loadKots);

  const advanceStatus = async (kotId, status) => {
    setBusyId(kotId);
    try {
      await api.patch(`/api/v1/kots/${kotId}/status`, { status });
      toastr.success(`Ticket marked ${status === "READY" ? "Ready to Serve" : "In Preparation"}.`);
      loadKots();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Update failed."));
    } finally {
      setBusyId(null);
    }
  };

  const visible = kots.filter((k) =>
    statusFilter === "ACTIVE" ? true : k.status === statusFilter
  );

  return (
    <div>
      <PageHeader
        title="Kitchen KOT Display"
        subtitle="FIFO incoming tickets from QR guests & waiters. Tap once to start or mark ready."
        actions={
          <div className="d-flex flex-wrap gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: "auto" }}
              aria-label="Filter by kitchen station"
              value={stationId}
              onChange={(e) => setStationId(e.target.value)}
            >
              <option value="">All Stations</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={loadKots}>
              <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
              Refresh
            </button>
          </div>
        }
      />

      <div className="d-flex flex-wrap gap-2 mb-4">
        <button
          type="button"
          className={`pp-chip ${statusFilter === "ACTIVE" ? "active" : ""}`}
          onClick={() => setStatusFilter("ACTIVE")}
        >
          All Active ({kots.length})
        </button>
        <button
          type="button"
          className={`pp-chip ${statusFilter === "PENDING" ? "active" : ""}`}
          onClick={() => setStatusFilter("PENDING")}
        >
          Pending ({kots.filter((k) => k.status === "PENDING").length})
        </button>
        <button
          type="button"
          className={`pp-chip ${statusFilter === "IN_PREPARATION" ? "active" : ""}`}
          onClick={() => setStatusFilter("IN_PREPARATION")}
        >
          Preparing ({kots.filter((k) => k.status === "IN_PREPARATION").length})
        </button>
      </div>

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="bi-check2-all"
          title="Kitchen queue is clear"
          description="New KOT batches placed by guests or waiters will stream here live."
        />
      ) : (
        <div className="row g-3">
          {visible.map((kot) => {
            const mins = elapsedMinutes(kot.createdAt);
            const timerColor = mins >= 20 ? "text-danger" : mins >= 10 ? "text-warning-emphasis" : "text-success";
            return (
              <div key={kot.id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                <div className="pp-card p-3 h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold fs-6">
                      Table {kot.tableCode} • KOT #{kot.kotNumber}
                    </span>
                    <span className={`small fw-bold pp-tabular ${timerColor}`}>{mins}m</span>
                  </div>

                  <div className="mb-3">
                    <StatusBadge status={kot.status} />
                  </div>

                  <ul className="list-unstyled mb-3 flex-grow-1 small border-top pt-2">
                    {kot.items.map((item) => (
                      <li key={item.id} className="py-1 border-bottom border-light">
                        <div className="fw-semibold">
                          <span className="pp-tabular">{item.quantity}×</span> {item.menuName}
                        </div>
                        {item.notes && (
                          <div className="text-danger small">Note: {item.notes}</div>
                        )}
                      </li>
                    ))}
                  </ul>

                  {kot.status === "PENDING" ? (
                    <button
                      type="button"
                      className="btn btn-primary w-100 mt-auto"
                      disabled={busyId === kot.id}
                      onClick={() => advanceStatus(kot.id, "IN_PREPARATION")}
                    >
                      <i className="bi bi-fire me-1" aria-hidden="true" />
                      Start Preparing
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-success w-100 mt-auto"
                      disabled={busyId === kot.id}
                      onClick={() => advanceStatus(kot.id, "READY")}
                    >
                      <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                      Mark Ready
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default KitchenKdsPage;
