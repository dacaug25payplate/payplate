import { useCallback, useEffect, useState } from "react";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ModalDialog from "../../components/ModalDialog";
import SafeImage from "../../components/SafeImage";

function OrderList() {
  const [orders, setOrders] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [menuList, setMenuList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedStatusId, setSelectedStatusId] = useState("");
  const [updating, setUpdating] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get("/orders/kitchen");
      setOrders(res.data);
    } catch {
      console.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStatuses = useCallback(async () => {
    try {
      const res = await api.get("/orders/getAllOrderStatus");
      setStatuses(res.data);
    } catch {
      console.error("Failed to fetch statuses");
    }
  }, []);

  const fetchMenu = useCallback(async () => {
    try {
      const res = await api.get("/Menu/getAllMenu");
      setMenuList(res.data);
    } catch {
      console.error("Failed to fetch menu");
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
      toastr.success(`Order #${selectedOrder.orderId} marked as delivered.`);
      setSelectedOrder(null);
      fetchOrders();
    } catch {
      toastr.error("Failed to update delivery status.");
    } finally {
      setUpdating(false);
    }
  };

  const getImage = (menuName) => {
    const found = menuList.find((m) => m.menuname === menuName);
    return found?.imageUrl ? `${API_BASE_URL}${found.imageUrl}` : "";
  };

  const readyOrders = orders
    .filter((order) => order.status === "READY")
    .sort((a, b) => new Date(a.orderDateTime) - new Date(b.orderDateTime));

  return (
    <div>
      <PageHeader
        title={`Ready for Delivery (${readyOrders.length})`}
        subtitle="Dishes prepared by the kitchen waiting to be served to guest tables."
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

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : readyOrders.length === 0 ? (
        <EmptyState
          icon="bi-bell-slash"
          title="No orders ready right now"
          description="Orders marked Ready by the kitchen will appear here for table delivery."
        />
      ) : (
        <div className="row g-3">
          {readyOrders.map((order, index) => {
            const isNext = index === 0;
            return (
              <div key={order.orderId} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                <button
                  type="button"
                  className={`pp-card pp-card-interactive w-100 h-100 p-3 text-start d-flex flex-column ${
                    isNext ? "border-success border-2" : ""
                  }`}
                  style={isNext ? { backgroundColor: "#f0fdf4" } : undefined}
                  onClick={() => {
                    const deliveredStatus = statuses.find(
                      (s) => s.statusname === "DELIVERED"
                    );
                    setSelectedOrder(order);
                    setSelectedStatusId(deliveredStatus?.orderstatusid || "");
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center w-100 mb-2">
                    <span className="fw-bold">Table {order.tableId}</span>
                    {isNext ? (
                      <span className="pp-badge pp-badge-ready">Serve First</span>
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
                      Serve order →
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* DELIVERY MODAL */}
      <ModalDialog
        open={Boolean(selectedOrder)}
        onClose={() => !updating && setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder.orderId} • Table ${selectedOrder.tableId}` : ""}
        subtitle="Confirm items before marking this order as delivered."
        titleId="waiter-order-modal-title"
        footer={
          selectedOrder && (
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 w-100">
              <div style={{ minWidth: "190px", flex: "1 1 190px" }}>
                <label htmlFor="waiter-status-select" className="visually-hidden">
                  Delivery status
                </label>
                <select
                  id="waiter-status-select"
                  className="form-select"
                  value={selectedStatusId}
                  disabled={selectedOrder.status !== "READY"}
                  onChange={(e) => setSelectedStatusId(Number(e.target.value))}
                >
                  <option value="">-- Select Status --</option>
                  {statuses
                    .filter((s) => s.statusname === "DELIVERED")
                    .map((s) => (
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
                  disabled={!selectedStatusId || updating}
                  onClick={updateStatus}
                >
                  {updating ? "Saving..." : "Mark Delivered"}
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

export default OrderList;
