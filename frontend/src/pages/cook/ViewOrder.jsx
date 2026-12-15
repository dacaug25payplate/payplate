import { useCallback, useEffect, useState } from "react";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ModalDialog from "../../components/ModalDialog";
import SafeImage from "../../components/SafeImage";

function ViewOrder() {
  const [orders, setOrders] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [menuList, setMenuList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedStatusId, setSelectedStatusId] = useState("");
  const [updating, setUpdating] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get("/orders/kitchen");
      const queuedOrders = res.data
        .filter((o) => o.status !== "READY" && o.status !== "DELIVERED")
        .sort((a, b) => a.orderId - b.orderId);
      setOrders(queuedOrders);
    } catch {
      console.error("Failed to fetch kitchen orders");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStatuses = useCallback(async () => {
    try {
      const res = await api.get("/orders/getAllOrderStatus");
      const orderPriority = { PENDING: 1, IN_PREPARATION: 2, READY: 3 };
      const cookStatuses = res.data
        .filter((s) => s.statusname !== "DELIVERED")
        .sort((a, b) => (orderPriority[a.statusname] || 99) - (orderPriority[b.statusname] || 99));
      setStatuses(cookStatuses);
    } catch {
      console.error("Failed to load order statuses");
    }
  }, []);

  const fetchMenu = useCallback(async () => {
    try {
      const res = await api.get("/Menu/getAllMenu");
      setMenuList(res.data);
    } catch {
      console.error("Failed to load menu");
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchStatuses();
    fetchMenu();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [fetchOrders, fetchStatuses, fetchMenu]);

  const updateStatus = async () => {
    if (!selectedStatusId || !selectedOrder) return;
    setUpdating(true);
    try {
      await api.put("/orders/updateStatus", {
        orderid: selectedOrder.orderId,
        orderstatusid: selectedStatusId
      });
      toastr.success(`Order #${selectedOrder.orderId} status updated.`);
      setSelectedOrder(null);
      fetchOrders();
    } catch {
      toastr.error("Failed to update order status.");
    } finally {
      setUpdating(false);
    }
  };

  const getImage = (menuName) => {
    const found = menuList.find((m) => m.menuname === menuName);
    return found?.imageUrl ? `${API_BASE_URL}${found.imageUrl}` : "";
  };

  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const prepCount = orders.filter((o) => o.status === "IN_PREPARATION").length;

  const filteredOrders = orders.filter((o) =>
    statusFilter === "ALL" ? true : o.status === statusFilter
  );

  return (
    <div>
      <PageHeader
        title="Kitchen Order Queue"
        subtitle="Orders are prioritized first-in, first-out (FIFO). Click a ticket to update progress."
        actions={
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={fetchOrders}
          >
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      {/* QUEUE FILTER CHIPS */}
      {!loading && orders.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter kitchen queue">
          <button
            type="button"
            className={`pp-chip ${statusFilter === "ALL" ? "active" : ""}`}
            onClick={() => setStatusFilter("ALL")}
          >
            All Active ({orders.length})
          </button>
          <button
            type="button"
            className={`pp-chip ${statusFilter === "PENDING" ? "active" : ""}`}
            onClick={() => setStatusFilter("PENDING")}
          >
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            className={`pp-chip ${statusFilter === "IN_PREPARATION" ? "active" : ""}`}
            onClick={() => setStatusFilter("IN_PREPARATION")}
          >
            In Preparation ({prepCount})
          </button>
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon="bi-check2-all"
          title="Kitchen queue is clear"
          description="All incoming orders have been prepared. New customer orders will appear here automatically."
        />
      ) : (
        <div className="row g-3">
          {filteredOrders.map((order) => {
            const isNextUp = orders[0]?.orderId === order.orderId;
            return (
              <div key={order.orderId} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                <button
                  type="button"
                  className={`pp-card pp-card-interactive w-100 h-100 p-3 text-start d-flex flex-column ${
                    isNextUp ? "border-success border-2" : ""
                  }`}
                  style={isNextUp ? { backgroundColor: "#f0fdf4" } : undefined}
                  onClick={() => {
                    setSelectedOrder(order);
                    setSelectedStatusId(order.orderstatusid);
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center w-100 mb-2">
                    <span className="fw-bold">Table {order.tableId}</span>
                    {isNextUp ? (
                      <span className="pp-badge pp-badge-ready">Next Up</span>
                    ) : (
                      <span className="small text-muted pp-tabular">#{order.orderId}</span>
                    )}
                  </div>

                  <div className="small text-muted mb-2 pp-tabular">Order #{order.orderId}</div>

                  <div className="mb-3">
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="mt-auto pt-2 border-top w-100 d-flex justify-content-between align-items-center small">
                    <span className="text-secondary fw-medium">
                      {order.items?.length || 0} dishes
                    </span>
                    <span className="fw-semibold" style={{ color: "var(--pp-primary)" }}>
                      Open ticket →
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* KITCHEN ORDER MODAL */}
      <ModalDialog
        open={Boolean(selectedOrder)}
        onClose={() => !updating && setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder.orderId} • Table ${selectedOrder.tableId}` : ""}
        subtitle="Review dishes and advance preparation status."
        titleId="cook-order-modal-title"
        footer={
          selectedOrder && (
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 w-100">
              <div style={{ minWidth: "190px", flex: "1 1 190px" }}>
                <label htmlFor="cook-status-select" className="visually-hidden">
                  Order status
                </label>
                <select
                  id="cook-status-select"
                  className="form-select"
                  value={selectedStatusId}
                  onChange={(e) => setSelectedStatusId(Number(e.target.value))}
                >
                  {statuses.map((s) => (
                    <option key={s.orderstatusid} value={s.orderstatusid}>
                      {s.statusname}
                    </option>
                  ))}
                </select>
              </div>

              <div className="d-flex gap-2 ms-auto">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setSelectedOrder(null)}
                  disabled={updating}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn pp-btn-primary"
                  onClick={updateStatus}
                  disabled={updating || !selectedStatusId}
                >
                  {updating ? "Updating..." : "Update Status"}
                </button>
              </div>
            </div>
          )
        }
      >
        {selectedOrder && (
          <div className="d-flex flex-column gap-3">
            {selectedOrder.items?.map((item, i) => (
              <div
                key={i}
                className="d-flex align-items-center gap-3 p-2 rounded border bg-light"
              >
                <SafeImage
                  src={getImage(item.menuName)}
                  alt={item.menuName}
                  className="rounded-3 flex-shrink-0"
                  style={{ width: "68px", height: "68px", objectFit: "cover" }}
                />
                <div className="flex-grow-1">
                  <div className="fw-bold">{item.menuName}</div>
                  <div className="small text-secondary pp-tabular">
                    Quantity: <strong>{item.quantity}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export default ViewOrder;
