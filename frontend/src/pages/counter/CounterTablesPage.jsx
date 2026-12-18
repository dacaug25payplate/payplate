import { useCallback, useEffect, useState } from "react";
import api from "../../api";
import toastr from "../../Services/toastrService";
import { getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import QrCodeImg from "../../components/QrCodeImg";
import ModalDialog from "../../components/ModalDialog";

function CounterTablesPage() {
  const [board, setBoard] = useState({ restaurant: null, zones: [], tables: [] });
  const [newZoneName, setNewZoneName] = useState("");
  const [tableForm, setTableForm] = useState({ zoneId: "", tableCode: "", capacity: 4, shape: "SQUARE" });
  const [settings, setSettings] = useState(null);
  const [qrModalTable, setQrModalTable] = useState(null);

  const loadBoard = useCallback(async () => {
    try {
      const res = await api.get("/api/v1/tables/board");
      setBoard(res.data);
      setSettings(res.data.restaurant);
      setTableForm((prev) => ({
        ...prev,
        zoneId: prev.zoneId || res.data.zones[0]?.id || ""
      }));
    } catch {
      toastr.error("Failed to load restaurant layout.");
    }
  }, []);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const addZone = async (e) => {
    e.preventDefault();
    if (!newZoneName.trim()) return;
    try {
      await api.post("/api/v1/restaurant/manage/zones", {
        name: newZoneName.trim(),
        sortOrder: board.zones.length + 1
      });
      setNewZoneName("");
      toastr.success("Dining zone added.");
      loadBoard();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to add zone."));
    }
  };

  const addTable = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/v1/restaurant/manage/tables", {
        ...tableForm,
        capacity: Number(tableForm.capacity),
        posX: board.tables.length % 4,
        posY: Math.floor(board.tables.length / 4)
      });
      setTableForm((p) => ({ ...p, tableCode: "" }));
      toastr.success("Table created with unique QR code.");
      loadBoard();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to create table."));
    }
  };

  const deleteTable = async (id) => {
    try {
      await api.delete(`/api/v1/restaurant/manage/tables/${id}`);
      toastr.info("Table deleted.");
      loadBoard();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Cannot delete table."));
    }
  };

  const regenerateQr = async (table) => {
    try {
      const res = await api.post(`/api/v1/restaurant/manage/tables/${table.id}/regenerate-qr`);
      setQrModalTable(res.data);
      toastr.success("QR token rotated! Print the new QR card.");
      loadBoard();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to rotate QR."));
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put("/api/v1/restaurant/manage/settings", {
        name: settings.name,
        address: settings.address,
        phone: settings.phone,
        currencyCode: settings.currencyCode,
        taxRate: Number(settings.taxRate),
        timezone: settings.timezone,
        autoReleaseTableOnPay: settings.autoReleaseTableOnPay,
        requireWaiterToOpenTable: settings.requireWaiterToOpenTable
      });
      toastr.success("Restaurant settings updated.");
      loadBoard();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to update settings."));
    }
  };

  const qrUrl = (table) => `${window.location.origin}/d/${table.qrToken}`;

  return (
    <div>
      <PageHeader
        title="Hotel Layout, Tables & QR Codes"
        subtitle="Arrange dining zones and tables, download printable QR codes, and configure hotel policies."
      />

      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-5">
          <div className="pp-card p-3 mb-4">
            <h2 className="h6 fw-bold mb-3">Add Dining Table</h2>
            <form onSubmit={addTable} className="row g-2">
              <div className="col-6">
                <label className="form-label small">Zone</label>
                <select
                  className="form-select form-select-sm"
                  value={tableForm.zoneId}
                  onChange={(e) => setTableForm({ ...tableForm, zoneId: e.target.value })}
                  required
                >
                  {board.zones.map((z) => (
                    <option key={z.id} value={z.id}>{z.name}</option>
                  ))}
                </select>
              </div>
              <div className="col-6">
                <label className="form-label small">Table Code *</label>
                <input
                  className="form-control form-control-sm"
                  placeholder="e.g. T5 or VIP-1"
                  value={tableForm.tableCode}
                  onChange={(e) => setTableForm({ ...tableForm, tableCode: e.target.value })}
                  required
                />
              </div>
              <div className="col-6">
                <label className="form-label small">Seats</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  className="form-control form-control-sm"
                  value={tableForm.capacity}
                  onChange={(e) => setTableForm({ ...tableForm, capacity: e.target.value })}
                />
              </div>
              <div className="col-6">
                <label className="form-label small">Shape</label>
                <select
                  className="form-select form-select-sm"
                  value={tableForm.shape}
                  onChange={(e) => setTableForm({ ...tableForm, shape: e.target.value })}
                >
                  <option value="SQUARE">Square</option>
                  <option value="ROUND">Round</option>
                  <option value="RECT">Booth / Rect</option>
                </select>
              </div>
              <div className="col-12 mt-2">
                <button type="submit" className="btn btn-sm pp-btn-primary w-100">
                  + Add Table &amp; Generate QR
                </button>
              </div>
            </form>

            <form onSubmit={addZone} className="input-group input-group-sm mt-3 pt-3 border-top">
              <input
                className="form-control"
                placeholder="New zone (e.g. Rooftop, Patio)"
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
              />
              <button type="submit" className="btn btn-outline-secondary">+ Add Zone</button>
            </form>
          </div>

          {settings && (
            <form onSubmit={saveSettings} className="pp-card p-3">
              <h2 className="h6 fw-bold mb-3">Restaurant Rules &amp; Tax</h2>
              <div className="row g-2">
                <div className="col-8">
                  <label className="form-label small">Restaurant Name</label>
                  <input
                    className="form-control form-control-sm"
                    value={settings.name}
                    onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  />
                </div>
                <div className="col-4">
                  <label className="form-label small">Tax %</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control form-control-sm"
                    value={settings.taxRate}
                    onChange={(e) => setSettings({ ...settings, taxRate: e.target.value })}
                  />
                </div>
                <div className="col-12 form-check form-switch ms-2 mt-2">
                  <input
                    id="auto-release"
                    type="checkbox"
                    className="form-check-input"
                    checked={settings.autoReleaseTableOnPay}
                    onChange={(e) => setSettings({ ...settings, autoReleaseTableOnPay: e.target.checked })}
                  />
                  <label htmlFor="auto-release" className="form-check-label small">
                    Auto-mark table Available after payment (off = requires Cleaning)
                  </label>
                </div>
                <div className="col-12 form-check form-switch ms-2">
                  <input
                    id="waiter-open"
                    type="checkbox"
                    className="form-check-input"
                    checked={settings.requireWaiterToOpenTable}
                    onChange={(e) => setSettings({ ...settings, requireWaiterToOpenTable: e.target.checked })}
                  />
                  <label htmlFor="waiter-open" className="form-check-label small">
                    Require Waiter to activate table before QR guests can order
                  </label>
                </div>
                <div className="col-12 mt-2">
                  <button type="submit" className="btn btn-sm btn-outline-primary">Save Settings</button>
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="col-12 col-lg-7">
          {board.zones.map((zone) => {
            const zoneTables = board.tables.filter((t) => t.zoneId === zone.id);
            return (
              <div key={zone.id} className="pp-card p-3 mb-3">
                <h3 className="h6 fw-bold mb-3">{zone.name} ({zoneTables.length} tables)</h3>
                <div className="row g-3">
                  {zoneTables.map((t) => (
                    <div key={t.id} className="col-6 col-md-4">
                      <div className="border rounded-3 p-3 h-100 d-flex flex-column bg-light">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-bold">{t.tableCode}</span>
                          <span className="small text-muted">{t.capacity} seats</span>
                        </div>
                        <div className="mb-2">
                          <StatusBadge status={t.status} />
                        </div>
                        <div className="mt-auto d-flex gap-1 pt-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary flex-fill"
                            onClick={() => setQrModalTable(t)}
                          >
                            <i className="bi bi-qr-code me-1" /> QR
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            aria-label={`Delete ${t.tableCode}`}
                            onClick={() => deleteTable(t.id)}
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ModalDialog
        open={Boolean(qrModalTable)}
        onClose={() => setQrModalTable(null)}
        title={qrModalTable ? `Table ${qrModalTable.tableCode} — Guest QR Code` : ""}
        size="sm"
      >
        {qrModalTable && (
          <div className="text-center">
            <div className="fw-bold mb-1">{board.restaurant?.name}</div>
            <div className="small text-muted mb-3">Scan to view menu, order &amp; pay</div>
            <div className="d-inline-block p-3 bg-white border rounded-3 mb-3">
              <QrCodeImg value={qrUrl(qrModalTable)} size={190} />
            </div>
            <div className="small text-break bg-light p-2 rounded border mb-3">
              <a href={`/d/${qrModalTable.qrToken}`} target="_blank" rel="noreferrer">
                {qrUrl(qrModalTable)}
              </a>
            </div>
            <div className="d-flex gap-2 justify-content-center">
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => window.print()}>
                <i className="bi bi-printer me-1" /> Print
              </button>
              <button type="button" className="btn btn-sm btn-outline-warning" onClick={() => regenerateQr(qrModalTable)}>
                Rotate QR
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export default CounterTablesPage;
