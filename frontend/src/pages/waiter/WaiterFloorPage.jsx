import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import api from "../../api";
import toastr from "../../Services/toastrService";
import { useKotStream } from "../../hooks/useKotStream";
import { formatMoney, getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import ModalDialog from "../../components/ModalDialog";

function WaiterFloorPage() {
  const token = useSelector((s) => s.user.token);
  const [board, setBoard] = useState({ restaurant: null, zones: [], tables: [] });
  const [kots, setKots] = useState([]);
  const [catalog, setCatalog] = useState({ items: [] });
  const [loading, setLoading] = useState(true);

  const [selectedTable, setSelectedTable] = useState(null);
  const [sessionKots, setSessionKots] = useState([]);
  const [orderCart, setOrderCart] = useState([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [boardRes, kotsRes] = await Promise.all([
        api.get("/api/v1/tables/board"),
        api.get("/api/v1/kots/kitchen")
      ]);
      setBoard(boardRes.data);
      setKots(kotsRes.data);
    } catch {
      console.error("Failed to load floor board");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    api.get("/api/v1/menu/catalog").then((r) => setCatalog(r.data)).catch(() => {});
  }, [loadAll]);

  useKotStream(token, loadAll);

  const openTableModal = async (table) => {
    setSelectedTable(table);
    setOrderCart([]);
    setMenuSearch("");
    if (table.activeSession?.id) {
      try {
        const res = await api.get(`/api/v1/kots/session/${table.activeSession.id}`);
        setSessionKots(res.data.kots);
      } catch {
        setSessionKots([]);
      }
    } else {
      setSessionKots([]);
    }
  };

  const handleOpenTable = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/api/v1/tables/${selectedTable.id}/open`);
      toastr.success(`Table ${selectedTable.tableCode} opened (${res.data.sessionCode}).`);
      await loadAll();
      setSelectedTable((prev) => ({ ...prev, status: "OCCUPIED", activeSession: res.data }));
    } catch (err) {
      toastr.error(getErrorMessage(err, "Unable to open table."));
    } finally {
      setBusy(false);
    }
  };

  const handleCleanTable = async () => {
    setBusy(true);
    try {
      await api.post(`/api/v1/tables/${selectedTable.id}/clean`);
      toastr.success(`Table ${selectedTable.tableCode} is now available.`);
      setSelectedTable(null);
      loadAll();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Unable to mark table available."));
    } finally {
      setBusy(false);
    }
  };

  const handleMarkDelivered = async (kotId) => {
    setBusy(true);
    try {
      await api.patch(`/api/v1/kots/${kotId}/status`, { status: "DELIVERED" });
      toastr.success("Order marked served.");
      await loadAll();
      if (selectedTable?.activeSession?.id) {
        const res = await api.get(`/api/v1/kots/session/${selectedTable.activeSession.id}`);
        setSessionKots(res.data.kots);
      }
    } catch (err) {
      toastr.error(getErrorMessage(err, "Update failed."));
    } finally {
      setBusy(false);
    }
  };

  const adjustQty = (item, delta) => {
    setOrderCart((prev) => {
      const found = prev.find((i) => i.id === item.id);
      if (!found && delta > 0) return [...prev, { ...item, quantity: 1 }];
      return prev
        .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
    });
  };

  const submitWaiterOrder = async () => {
    if (!selectedTable?.activeSession?.id || orderCart.length === 0) return;
    setBusy(true);
    try {
      await api.post("/api/v1/kots", {
        tableSessionId: selectedTable.activeSession.id,
        items: orderCart.map((i) => ({ menuItemId: i.id, quantity: i.quantity }))
      });
      toastr.success(`Order placed for Table ${selectedTable.tableCode}.`);
      setOrderCart([]);
      await loadAll();
      const res = await api.get(`/api/v1/kots/session/${selectedTable.activeSession.id}`);
      setSessionKots(res.data.kots);
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to place order."));
    } finally {
      setBusy(false);
    }
  };

  const readyKots = kots.filter((k) => k.status === "READY");
  const currency = board.restaurant?.currencyCode || "INR";

  const filteredMenu = catalog.items.filter(
    (i) =>
      i.available &&
      (!menuSearch.trim() || i.name.toLowerCase().includes(menuSearch.trim().toLowerCase()))
  );

  return (
    <div>
      <PageHeader
        title="Floor & Table Service"
        subtitle="Serve Ready KOTs, take walk-in orders on behalf of customers, and manage table availability."
        actions={
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={loadAll}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      {readyKots.length > 0 && (
        <div className="pp-card p-3 mb-4 border-success border-2" style={{ background: "#f0fdf4" }}>
          <div className="fw-bold text-success mb-2">
            <i className="bi bi-bell-fill me-2" aria-hidden="true" />
            Ready to Serve ({readyKots.length})
          </div>
          <div className="d-flex flex-wrap gap-2">
            {readyKots.map((k) => (
              <button
                key={k.id}
                type="button"
                className="btn btn-sm btn-success"
                disabled={busy}
                onClick={() => handleMarkDelivered(k.id)}
              >
                Table {k.tableCode} • KOT #{k.kotNumber} ({k.items.length} dishes) — Serve ✓
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : (
        board.zones.map((zone) => {
          const zoneTables = board.tables.filter((t) => t.zoneId === zone.id);
          return (
            <section key={zone.id} className="mb-4">
              <h2 className="h6 fw-bold text-uppercase text-muted mb-3">{zone.name}</h2>
              <div className="row g-3">
                {zoneTables.map((t) => {
                  const hasReady = readyKots.some((k) => k.tableId === t.id);
                  return (
                    <div key={t.id} className="col-6 col-sm-4 col-md-3 col-xl-2">
                      <button
                        type="button"
                        className={`pp-card pp-card-interactive w-100 p-3 text-start ${hasReady ? "border-success border-2" : ""}`}
                        onClick={() => openTableModal(t)}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="fw-bold fs-5">{t.tableCode}</span>
                          <span className="small text-muted">{t.capacity}p</span>
                        </div>
                        <StatusBadge status={t.status} />
                        {hasReady && (
                          <div className="small fw-bold text-success mt-2">
                            <i className="bi bi-bell-fill me-1" /> Food Ready
                          </div>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      <ModalDialog
        open={Boolean(selectedTable)}
        onClose={() => !busy && setSelectedTable(null)}
        title={selectedTable ? `Table ${selectedTable.tableCode}` : ""}
        subtitle={
          selectedTable?.activeSession
            ? `Active Session ${selectedTable.activeSession.sessionCode}`
            : "Table currently inactive"
        }
      >
        {selectedTable && (
          <div className="d-flex flex-column gap-3">
            <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between">
              <StatusBadge status={selectedTable.status} />
              <div className="d-flex gap-2">
                {!selectedTable.activeSession && selectedTable.status !== "CLEANING" && (
                  <button type="button" className="btn btn-sm pp-btn-primary" onClick={handleOpenTable} disabled={busy}>
                    Open Table Session
                  </button>
                )}
                {selectedTable.status === "CLEANING" && (
                  <button type="button" className="btn btn-sm btn-success" onClick={handleCleanTable} disabled={busy}>
                    Mark Clean &amp; Available
                  </button>
                )}
              </div>
            </div>

            {selectedTable.activeSession && (
              <>
                <div>
                  <h3 className="h6 fw-bold mb-2">Placed KOTs ({sessionKots.length})</h3>
                  {sessionKots.length === 0 ? (
                    <div className="small text-muted">No dishes ordered yet.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {sessionKots.map((k) => (
                        <div key={k.id} className="p-2 border rounded bg-light small">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <strong>KOT #{k.kotNumber}</strong>
                            <div className="d-flex align-items-center gap-2">
                              <StatusBadge status={k.status} />
                              {k.status === "READY" && (
                                <button
                                  type="button"
                                  className="btn btn-xs btn-success py-0 px-2"
                                  onClick={() => handleMarkDelivered(k.id)}
                                >
                                  Serve
                                </button>
                              )}
                            </div>
                          </div>
                          <div>{k.items.map((i) => `${i.quantity}× ${i.menuName}`).join(", ")}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {selectedTable.activeSession.status === "ACTIVE" && (
                  <div className="pt-3 border-top">
                    <h3 className="h6 fw-bold mb-2">Order on Customer Request</h3>
                    <input
                      type="search"
                      className="form-control form-control-sm mb-2"
                      placeholder="Search available dishes..."
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                    />
                    <div style={{ maxHeight: "200px", overflowY: "auto" }} className="d-flex flex-column gap-1 mb-2">
                      {filteredMenu.map((item) => {
                        const qty = orderCart.find((c) => c.id === item.id)?.quantity || 0;
                        return (
                          <div key={item.id} className="d-flex justify-content-between align-items-center p-2 border rounded small">
                            <div>
                              <span className="fw-semibold">{item.name}</span>
                              <span className="text-muted ms-2 pp-tabular">{formatMoney(item.price, currency)}</span>
                            </div>
                            <div className="d-flex align-items-center gap-1">
                              {qty > 0 && (
                                <>
                                  <button type="button" className="btn btn-sm btn-light py-0 px-2" onClick={() => adjustQty(item, -1)}>−</button>
                                  <span className="fw-bold px-1 pp-tabular">{qty}</span>
                                </>
                              )}
                              <button type="button" className="btn btn-sm btn-outline-success py-0 px-2" onClick={() => adjustQty(item, 1)}>+</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {orderCart.length > 0 && (
                      <button type="button" className="btn pp-btn-primary w-100 btn-sm" onClick={submitWaiterOrder} disabled={busy}>
                        Send KOT to Kitchen ({orderCart.reduce((s, i) => s + i.quantity, 0)} items)
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export default WaiterFloorPage;
