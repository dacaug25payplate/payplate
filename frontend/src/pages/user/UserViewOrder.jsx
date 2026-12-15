import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import SafeImage from "../../components/SafeImage";

function UserOrders() {
  const navigate = useNavigate();
  const userId = useSelector((s) => s.user.user?.userid);

  const [orders, setOrders] = useState([]);
  const [menuList, setMenuList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeOrder, setActiveOrder] = useState(null);
  const [workingItems, setWorkingItems] = useState([]);
  const [addSearch, setAddSearch] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState(false);
  const [checkingBillId, setCheckingBillId] = useState(null);

  const drawerRef = useRef(null);

  const fetchOrders = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await api.get(`/orders/user/${userId}`);
      const sorted = res.data
        .sort((a, b) => new Date(b.orderdatetime) - new Date(a.orderdatetime))
        .map((o) => ({
          ...o,
          orderItems: o.orderItems.map((i) => ({
            ...i,
            originalQty: i.quantity,
            price: i.quantity > 0 ? i.totaldishprice / i.quantity : 0
          }))
        }));
      setOrders(sorted);
    } catch {
      toastr.error("Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const fetchMenu = useCallback(async () => {
    try {
      const res = await api.get("/Menu/getAllMenu");
      setMenuList(res.data);
    } catch {
      console.error("Failed to fetch menu list");
    }
  }, []);

  useEffect(() => {
    if (userId) {
      fetchOrders();
      fetchMenu();
    } else {
      setLoading(false);
    }
  }, [userId, fetchOrders, fetchMenu]);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    if (activeOrder && !drawer.open) {
      drawer.showModal();
    } else if (!activeOrder && drawer.open) {
      drawer.close();
    }
  }, [activeOrder]);

  const openOrder = (order) => {
    const mergedItems = order.orderItems.map((item) => {
      const menu = menuList.find((m) => m.menuid === item.menuid);
      return {
        ...item,
        imageUrl: menu?.imageUrl || "",
        menuname: menu?.menuname || item.menuname
      };
    });

    setAddSearch("");
    setActiveOrder(order);
    setWorkingItems(JSON.parse(JSON.stringify(mergedItems)));
  };

  const increase = (menu) => {
    setWorkingItems((prev) => {
      const item = prev.find((i) => i.menuid === menu.menuid);
      if (item) {
        return prev.map((i) =>
          i.menuid === menu.menuid
            ? {
                ...i,
                quantity: i.quantity + 1,
                totaldishprice: (i.quantity + 1) * i.price
              }
            : i
        );
      }
      return [
        ...prev,
        {
          menuid: menu.menuid,
          menuname: menu.menuname,
          imageUrl: menu.imageUrl,
          price: menu.price,
          quantity: 1,
          originalQty: 0,
          totaldishprice: menu.price
        }
      ];
    });
  };

  const decrease = (menuid) => {
    setWorkingItems((prev) =>
      prev
        .map((i) =>
          i.menuid === menuid
            ? {
                ...i,
                quantity: i.quantity - 1,
                totaldishprice: (i.quantity - 1) * i.price
              }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const isOrderEditable = (order) =>
    order && order.statusname !== "READY" && order.statusname !== "DELIVERED";

  const updateOrder = async () => {
    if (!isOrderEditable(activeOrder)) {
      toastr.warning(`Order is ${activeOrder.statusname}. Updates are locked.`);
      return;
    }

    if (workingItems.length === 0) {
      toastr.warning("Order must contain at least one item.");
      return;
    }

    setUpdatingOrder(true);
    try {
      for (const orig of activeOrder.orderItems) {
        const stillPresent = workingItems.find((w) => w.menuid === orig.menuid);
        if (!stillPresent && orig.originalQty > 0) {
          await api.post("/orders/update", {
            orderid: activeOrder.orderid,
            menuid: orig.menuid,
            quantity: -orig.originalQty
          });
        }
      }

      for (const item of workingItems) {
        const base = item.originalQty || 0;
        const delta = item.quantity - base;

        if (delta !== 0) {
          await api.post("/orders/update", {
            orderid: activeOrder.orderid,
            menuid: item.menuid,
            quantity: delta
          });
        }
      }

      toastr.success(`Order #${activeOrder.orderid} updated.`);
      setActiveOrder(null);
      fetchOrders();
    } catch (err) {
      const msg =
        typeof err.response?.data === "string"
          ? err.response.data
          : "Failed to update order";
      toastr.error(msg);
    } finally {
      setUpdatingOrder(false);
    }
  };

  const viewBill = async (orderId) => {
    setCheckingBillId(orderId);
    try {
      await api.get(`/api/billing/by-order/${orderId}`);
      navigate(`/user/viewbill/${orderId}`);
    } catch {
      toastr.info("Bill has not been generated yet. Please check back once your order is served.");
    } finally {
      setCheckingBillId(null);
    }
  };

  const totalAmount = workingItems.reduce((s, i) => s + Number(i.totaldishprice || 0), 0);

  const formatDate = (dt) =>
    new Date(dt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

  const formatTime = (dt) =>
    new Date(dt).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    });

  const filteredAddMore = menuList.filter((m) =>
    m.menuname?.toLowerCase().includes(addSearch.trim().toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="My Orders"
        subtitle="Track order status, modify active items, or settle your bill."
        actions={
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={fetchOrders}
            >
              <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              className="btn pp-btn-primary btn-sm"
              onClick={() => navigate("/user/viewmenu")}
            >
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              New Order
            </button>
          </div>
        }
      />

      {loading ? (
        <ListSkeleton rows={4} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon="bi-bag-x"
          title="No orders yet"
          description="When you place an order from the menu, you can track its preparation status and pay your bill here."
          action={
            <button
              type="button"
              className="btn pp-btn-primary"
              onClick={() => navigate("/user/viewmenu")}
            >
              Browse Menu
            </button>
          }
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          {orders.map((order) => {
            const editable = isOrderEditable(order);
            return (
              <article key={order.orderid} className="pp-card p-3 p-md-4">
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <h2 className="h6 fw-bold mb-0 pp-tabular">Order #{order.orderid}</h2>
                      <StatusBadge status={order.statusname} />
                      <span className="pp-badge pp-badge-neutral">Table {order.tableid}</span>
                    </div>

                    <div className="small text-muted d-flex flex-wrap gap-3 mt-1">
                      <span>
                        <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                        {formatDate(order.orderdatetime)}
                      </span>
                      <span>
                        <i className="bi bi-clock me-1" aria-hidden="true" />
                        {formatTime(order.orderdatetime)}
                      </span>
                      <span>
                        <i className="bi bi-basket2 me-1" aria-hidden="true" />
                        {order.orderItems?.length || 0} items
                      </span>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap align-items-center justify-content-between justify-content-md-end gap-3">
                    <div className="text-md-end">
                      <div className="small text-muted">Total</div>
                      <div className="h5 fw-bold text-success mb-0 pp-tabular">
                        ₹{Number(order.totalamount || 0).toFixed(2)}
                      </div>
                    </div>

                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={() => openOrder(order)}
                      >
                        <i className={`bi ${editable ? "bi-pencil-square" : "bi-eye"} me-1`} aria-hidden="true" />
                        {editable ? "Manage Order" : "Details"}
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        disabled={checkingBillId === order.orderid}
                        onClick={() => viewBill(order.orderid)}
                      >
                        {checkingBillId === order.orderid ? (
                          <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                        ) : (
                          <>
                            <i className="bi bi-receipt me-1" aria-hidden="true" />
                            View Bill
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* SLIDE-OVER ORDER EDITOR / DETAILS DRAWER */}
      <dialog
        ref={drawerRef}
        className="pp-drawer-right"
        aria-labelledby="pp-order-drawer-title"
        onCancel={(e) => {
          e.preventDefault();
          setActiveOrder(null);
        }}
        onClick={(e) => {
          const drawer = drawerRef.current;
          if (!drawer) return;
          const r = drawer.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
            setActiveOrder(null);
          }
        }}
      >
        {activeOrder && (
          <>
            <div className="pp-dialog-header">
              <div>
                <h2 id="pp-order-drawer-title" className="h5 fw-bold mb-1 pp-tabular">
                  Order #{activeOrder.orderid} • Table {activeOrder.tableid}
                </h2>
                <StatusBadge status={activeOrder.statusname} />
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Close order details"
                onClick={() => setActiveOrder(null)}
              />
            </div>

            <div className="pp-dialog-body">
              {!isOrderEditable(activeOrder) ? (
                <div className="alert alert-secondary small py-2 mb-3">
                  This order is already <strong>{activeOrder.statusname}</strong> and can no longer be modified.
                </div>
              ) : activeOrder.statusname !== "PENDING" ? (
                <div className="alert alert-info small py-2 mb-3">
                  Your order is in preparation. You can add new dishes or adjust newly added items.
                </div>
              ) : null}

              <div className="d-flex flex-column gap-2 mb-4">
                {workingItems.map((item) => (
                  <div key={item.menuid} className="pp-card p-2 p-sm-3">
                    <div className="d-flex gap-3 align-items-center">
                      <SafeImage
                        src={item.imageUrl ? `${API_BASE_URL}${item.imageUrl}` : ""}
                        alt={item.menuname}
                        className="rounded-3 flex-shrink-0"
                        style={{ width: "56px", height: "56px", objectFit: "cover" }}
                      />

                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-bold small">{item.menuname}</div>
                        <div className="text-muted pp-tabular" style={{ fontSize: "0.78rem" }}>
                          ₹{Number(item.price || 0).toFixed(2)}
                          {item.originalQty > 0 && ` • Ordered: ${item.originalQty}`}
                        </div>

                        <div className="d-flex align-items-center gap-2 mt-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary py-0 px-2"
                            aria-label={`Decrease ${item.menuname}`}
                            disabled={
                              !isOrderEditable(activeOrder) ||
                              (activeOrder.statusname !== "PENDING" && item.quantity <= item.originalQty)
                            }
                            onClick={() => decrease(item.menuid)}
                          >
                            −
                          </button>
                          <span className="fw-bold small pp-tabular">{item.quantity}</span>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success py-0 px-2"
                            aria-label={`Increase ${item.menuname}`}
                            disabled={!isOrderEditable(activeOrder)}
                            onClick={() => increase(item)}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="fw-bold text-success pp-tabular">
                        ₹{Number(item.totaldishprice || 0).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {isOrderEditable(activeOrder) && (
                <div className="pt-3 border-top">
                  <h3 className="h6 fw-bold mb-2">Add More Dishes</h3>
                  <input
                    type="search"
                    className="form-control form-control-sm mb-3"
                    placeholder="Search dishes to add..."
                    aria-label="Search dishes to add"
                    value={addSearch}
                    onChange={(e) => setAddSearch(e.target.value)}
                  />
                  <div className="d-flex flex-column gap-2">
                    {filteredAddMore.map((menu) => (
                      <div
                        key={menu.menuid}
                        className="d-flex justify-content-between align-items-center p-2 rounded border bg-white"
                      >
                        <div>
                          <div className="small fw-semibold">{menu.menuname}</div>
                          <div className="text-muted pp-tabular" style={{ fontSize: "0.75rem" }}>
                            ₹{Number(menu.price || 0).toFixed(2)}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success"
                          onClick={() => increase(menu)}
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 border-top bg-light">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="fw-medium text-secondary">Updated Total</span>
                <span className="h5 fw-bold text-success mb-0 pp-tabular">
                  ₹{totalAmount.toFixed(2)}
                </span>
              </div>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary flex-fill"
                  onClick={() => setActiveOrder(null)}
                  disabled={updatingOrder}
                >
                  Close
                </button>
                {isOrderEditable(activeOrder) && (
                  <button
                    type="button"
                    className="btn pp-btn-primary flex-fill"
                    onClick={updateOrder}
                    disabled={updatingOrder}
                  >
                    {updatingOrder ? "Saving..." : "Save Changes"}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}

export default UserOrders;
