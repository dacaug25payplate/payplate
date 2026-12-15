import { useCallback, useEffect, useState, useRef } from "react";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ModalDialog from "../../components/ModalDialog";

const STATUS_PRIORITY = {
  DELIVERED: 1,
  READY: 2,
  IN_PREPARATION: 3,
  PENDING: 4
};

function AdminViewOrders() {
  const [orders, setOrders] = useState([]);
  const [paymentStatusMap, setPaymentStatusMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [generatingBill, setGeneratingBill] = useState(false);
  const [filterTab, setFilterTab] = useState("ACTIVE");
  const [searchText, setSearchText] = useState("");

  const intervalRef = useRef(null);

  const sortOrders = useCallback(
    (list) =>
      [...list].sort(
        (a, b) =>
          (STATUS_PRIORITY[a.status] || 99) - (STATUS_PRIORITY[b.status] || 99)
      ),
    []
  );

  const loadData = useCallback(async () => {
    try {
      const [ordersRes, statusRes] = await Promise.all([
        api.get("/orders/kitchen"),
        api.get("/api/billing/status-map")
      ]);
      setOrders(sortOrders(ordersRes.data));
      setPaymentStatusMap(statusRes.data);
    } catch (err) {
      console.error("Failed to load admin orders:", err);
    } finally {
      setLoading(false);
    }
  }, [sortOrders]);

  useEffect(() => {
    loadData();
    intervalRef.current = setInterval(loadData, 5000);
    return () => clearInterval(intervalRef.current);
  }, [loadData]);

  const generateBill = async (order) => {
    setGeneratingBill(true);
    try {
      await api.post("/api/billing/generate", null, {
        params: { orderId: order.orderId }
      });

      toastr.success(`Bill generated for Order #${order.orderId}`);
      setSelectedOrder(null);
      loadData();
    } catch (err) {
      console.error("Generate bill error:", err);
      const message =
        err.response?.data?.message ||
        (typeof err.response?.data === "string"
          ? err.response.data
          : "Failed to generate bill");
      toastr.error(message);
    } finally {
      setGeneratingBill(false);
    }
  };

  const activeOrdersCount = orders.filter(
    (o) => paymentStatusMap[o.orderId] !== "PAID"
  ).length;
  const unpaidCount = orders.filter(
    (o) => paymentStatusMap[o.orderId] === "UNPAID"
  ).length;
  const paidOrders = orders.filter(
    (o) => paymentStatusMap[o.orderId] === "PAID"
  );
  const paidRevenue = paidOrders.reduce(
    (sum, o) => sum + Number(o.totalAmount || 0),
    0
  );

  const filteredOrders = orders.filter((order) => {
    const paymentStatus = paymentStatusMap[order.orderId];
    if (filterTab === "ACTIVE" && paymentStatus === "PAID") return false;
    if (filterTab === "PAID" && paymentStatus !== "PAID") return false;

    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      const matchesOrder = String(order.orderId).includes(q);
      const matchesTable = String(order.tableId).includes(q);
      const matchesStatus = order.status?.toLowerCase().includes(q);
      return matchesOrder || matchesTable || matchesStatus;
    }
    return true;
  });

  const selectedPaymentStatus = selectedOrder
    ? paymentStatusMap[selectedOrder.orderId]
    : undefined;
  const showGenerateButton =
    selectedOrder && selectedOrder.status === "DELIVERED" && selectedPaymentStatus !== "PAID";
  const enableGenerateButton = selectedPaymentStatus === undefined;

  return (
    <div>
      <PageHeader
        title="Orders & Billing Overview"
        subtitle="Live order pipeline, bill generation, and revenue tracking (auto-updates every 5s)."
        actions={
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={loadData}
          >
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      {/* KPI SUMMARY CARDS */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Active / Open</div>
            <div className="h4 fw-bold mb-0 pp-tabular">{activeOrdersCount}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Awaiting Payment</div>
            <div className="h4 fw-bold text-warning-emphasis mb-0 pp-tabular">{unpaidCount}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Paid Orders</div>
            <div className="h4 fw-bold text-success mb-0 pp-tabular">{paidOrders.length}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="pp-card p-3">
            <div className="small text-muted">Collected Order Value</div>
            <div className="h4 fw-bold mb-0 pp-tabular" style={{ color: "var(--pp-primary)" }}>
              ₹{paidRevenue.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* FILTER TABS & SEARCH */}
      <div className="pp-card p-3 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex flex-wrap gap-2" role="group" aria-label="Order filter tabs">
            <button
              type="button"
              className={`pp-chip ${filterTab === "ACTIVE" ? "active" : ""}`}
              onClick={() => setFilterTab("ACTIVE")}
            >
              Active / Unpaid ({activeOrdersCount})
            </button>
            <button
              type="button"
              className={`pp-chip ${filterTab === "PAID" ? "active" : ""}`}
              onClick={() => setFilterTab("PAID")}
            >
              Paid History ({paidOrders.length})
            </button>
            <button
              type="button"
              className={`pp-chip ${filterTab === "ALL" ? "active" : ""}`}
              onClick={() => setFilterTab("ALL")}
            >
              All ({orders.length})
            </button>
          </div>

          <div style={{ minWidth: "240px", maxWidth: "320px", flex: "1 1 240px" }}>
            <label htmlFor="admin-order-search" className="visually-hidden">
              Search orders
            </label>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-search" aria-hidden="true" />
              </span>
              <input
                id="admin-order-search"
                type="search"
                className="form-control border-start-0"
                placeholder="Search Order #, Table #, or Status"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={8} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon="bi-receipt"
          title="No matching orders"
          description="Try switching filter tabs or clearing your search query."
        />
      ) : (
        <div className="row g-3">
          {filteredOrders.map((order) => {
            const paymentStatus = paymentStatusMap[order.orderId] || "NO_BILL";
            return (
              <div key={order.orderId} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                <button
                  type="button"
                  className="pp-card pp-card-interactive w-100 h-100 p-3 text-start d-flex flex-column"
                  onClick={() => setSelectedOrder(order)}
                >
                  <div className="d-flex justify-content-between align-items-center w-100 mb-2">
                    <span className="fw-bold">Table {order.tableId}</span>
                    <span className="small text-muted pp-tabular">#{order.orderId}</span>
                  </div>

                  <div className="d-flex flex-wrap gap-1 mb-3">
                    <StatusBadge status={order.status} />
                    <StatusBadge status={paymentStatus} />
                  </div>

                  <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center w-100">
                    <span className="small text-muted">
                      {order.items?.length || 0} items
                    </span>
                    <span className="fw-bold text-success pp-tabular">
                      ₹{Number(order.totalAmount || 0).toFixed(2)}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ORDER DETAIL & BILL GENERATION MODAL */}
      <ModalDialog
        open={Boolean(selectedOrder)}
        onClose={() => !generatingBill && setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder.orderId} • Table ${selectedOrder.tableId}` : ""}
        titleId="admin-order-modal-title"
        footer={
          selectedOrder && (
            <>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setSelectedOrder(null)}
                disabled={generatingBill}
              >
                Close
              </button>
              {showGenerateButton && (
                <button
                  type="button"
                  className="btn pp-btn-primary"
                  disabled={!enableGenerateButton || generatingBill}
                  onClick={() => generateBill(selectedOrder)}
                >
                  {generatingBill
                    ? "Generating..."
                    : selectedPaymentStatus === "UNPAID"
                      ? "Waiting for Customer Payment"
                      : "Generate Bill"}
                </button>
              )}
            </>
          )
        }
      >
        {selectedOrder && (
          <div>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <StatusBadge status={selectedOrder.status} />
              <StatusBadge status={selectedPaymentStatus || "NO_BILL"} />
            </div>

            <div className="pp-table-wrap mb-3">
              <table className="pp-table">
                <thead>
                  <tr>
                    <th scope="col">Dish</th>
                    <th scope="col" className="text-end">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items?.map((item, i) => (
                    <tr key={i}>
                      <td>{item.menuName}</td>
                      <td className="text-end fw-semibold pp-tabular">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="d-flex justify-content-between align-items-center pt-2">
              <span className="fw-bold">Order Subtotal</span>
              <span className="h5 fw-bold text-success mb-0 pp-tabular">
                ₹{Number(selectedOrder.totalAmount || 0).toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export default AdminViewOrders;
