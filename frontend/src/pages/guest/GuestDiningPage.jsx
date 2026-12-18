import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import { useKotStream } from "../../hooks/useKotStream";
import { formatMoney, generateUuid, getErrorMessage, getMealPeriod } from "../../lib/format";
import MenuFilterBar from "../../components/MenuFilterBar";
import SafeImage from "../../components/SafeImage";
import { DietaryBadge, StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ConfirmDialog from "../../components/ConfirmDialog";

function GuestDiningPage() {
  const { qrToken } = useParams();
  const [boot, setBoot] = useState(null);
  const [guestToken, setGuestToken] = useState("");
  const [bootError, setBootError] = useState("");
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState("MENU");
  const [catalog, setCatalog] = useState({ categories: [], subCategories: [], items: [] });
  const [searchText, setSearchText] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [subCategoryId, setSubCategoryId] = useState("");

  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [placingKot, setPlacingKot] = useState(false);

  const [sessionKots, setSessionKots] = useState({ runningSubtotal: 0, kots: [] });
  const [bill, setBill] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [showCookConfirm, setShowCookConfirm] = useState(false);
  const [paying, setPaying] = useState(false);

  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);

  const cartDrawerRef = useRef(null);
  const idempotencyRef = useRef(generateUuid());

  const loadSessionOrders = useCallback(async (sessionId) => {
    if (!sessionId) return;
    try {
      const res = await api.get(`/api/v1/kots/session/${sessionId}`);
      setSessionKots(res.data);
    } catch {
      // Ignore transient errors
    }
  }, []);

  const loadBill = useCallback(async (sessionId) => {
    if (!sessionId) return;
    try {
      const res = await api.get(`/api/v1/billing/sessions/${sessionId}`);
      setBill(res.data);
    } catch {
      setBill(null);
    }
  }, []);

  const enterTable = useCallback(async () => {
    setLoading(true);
    setBootError("");
    try {
      const res = await api.post(`/api/v1/public/qr/${encodeURIComponent(qrToken)}/enter`);
      const data = res.data;
      setBoot(data);
      if (data.guestToken) {
        sessionStorage.setItem("pp_guest_token", data.guestToken);
        setGuestToken(data.guestToken);
      } else {
        sessionStorage.removeItem("pp_guest_token");
        setGuestToken("");
      }

      const menuRes = await api.get(`/api/v1/public/menu/${data.restaurant.id}`);
      setCatalog(menuRes.data);

      if (data.session?.id) {
        await Promise.all([loadSessionOrders(data.session.id), loadBill(data.session.id)]);
      }
    } catch (err) {
      setBootError(getErrorMessage(err, "Unable to open this dining table QR code."));
    } finally {
      setLoading(false);
    }
  }, [qrToken, loadSessionOrders, loadBill]);

  useEffect(() => {
    enterTable();
    return () => sessionStorage.removeItem("pp_guest_token");
  }, [enterTable]);

  const handleStreamEvent = useCallback(() => {
    if (boot?.session?.id) {
      loadSessionOrders(boot.session.id);
      loadBill(boot.session.id);
    }
  }, [boot?.session?.id, loadSessionOrders, loadBill]);

  const liveConnected = useKotStream(guestToken, handleStreamEvent);

  useEffect(() => {
    if (bill?.paymentStatus !== "COUNTER_PENDING" || !boot?.session?.id) return;
    const id = setInterval(() => loadBill(boot.session.id), 2500);
    return () => clearInterval(id);
  }, [bill?.paymentStatus, boot?.session?.id, loadBill]);

  useEffect(() => {
    const drawer = cartDrawerRef.current;
    if (!drawer) return;
    if (showCart && !drawer.open) drawer.showModal();
    else if (!showCart && drawer.open) drawer.close();
  }, [showCart]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return catalog.items.filter(
      (item) =>
        (!q ||
          item.name.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q)) &&
        (categoryId === null || item.category?.id === categoryId) &&
        (subCategoryId === "" || item.subCategory?.id === subCategoryId)
    );
  }, [catalog.items, searchText, categoryId, subCategoryId]);

  const updateCartQty = (item, delta) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (!existing && delta > 0) {
        return [...prev, { ...item, quantity: 1, notes: "" }];
      }
      return prev
        .map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0);
    });
  };

  const updateNotes = (id, notes) => {
    setCart((prev) => prev.map((c) => (c.id === id ? { ...c, notes } : c)));
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + Number(i.price) * i.quantity, 0);

  const placeKot = async () => {
    if (!boot?.session?.id || cart.length === 0) return;
    setPlacingKot(true);
    try {
      await api.post(
        "/api/v1/kots",
        {
          items: cart.map((i) => ({ menuItemId: i.id, quantity: i.quantity, notes: i.notes || null }))
        },
        { headers: { "X-Idempotency-Key": idempotencyRef.current } }
      );
      idempotencyRef.current = generateUuid();
      setCart([]);
      setShowCart(false);
      toastr.success("Order sent to kitchen! Placed orders cannot be edited, but you can add more anytime.");
      await loadSessionOrders(boot.session.id);
      setTab("ORDERS");
    } catch (err) {
      toastr.error(getErrorMessage(err, "Unable to place order."));
    } finally {
      setPlacingKot(false);
    }
  };

  const hasCookingKots = sessionKots.kots.some(
    (k) => k.status === "PENDING" || k.status === "IN_PREPARATION"
  );

  const handleFinishMeal = async () => {
    setShowCookConfirm(false);
    if (!boot?.session?.id) return;
    setFinishing(true);
    try {
      const res = await api.post(`/api/v1/billing/sessions/${boot.session.id}/finish`);
      setBill(res.data);
      setTab("BILL");
      toastr.success("Your consolidated bill is ready.");
    } catch (err) {
      toastr.error(getErrorMessage(err, "Could not generate bill yet."));
    } finally {
      setFinishing(false);
    }
  };

  const handlePayOnline = async (method) => {
    setPaying(true);
    try {
      const res = await api.post(`/api/v1/billing/sessions/${boot.session.id}/pay-online`, { method });
      setBill(res.data);
      toastr.success("Payment complete! Thank you for dining with us.");
    } catch (err) {
      toastr.error(getErrorMessage(err, "Payment failed."));
    } finally {
      setPaying(false);
    }
  };

  const handlePayAtCounter = async () => {
    setPaying(true);
    try {
      const res = await api.post(`/api/v1/billing/sessions/${boot.session.id}/pay-at-counter`);
      setBill(res.data);
      toastr.info("Counter notified. Please pay at the billing desk.");
    } catch (err) {
      toastr.error(getErrorMessage(err, "Unable to notify counter."));
    } finally {
      setPaying(false);
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    if (!rating) return toastr.warning("Please select a star rating.");
    try {
      await api.post("/api/v1/public/feedbacks", { rating, comments });
      setFeedbackSent(true);
      toastr.success("Thank you for your feedback!");
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to submit feedback."));
    }
  };

  if (loading) {
    return (
      <div className="container py-4">
        <CardGridSkeleton count={6} />
      </div>
    );
  }

  if (bootError || !boot) {
    return (
      <div className="container py-5">
        <EmptyState
          icon="bi-qr-code"
          title="Table QR Unavailable"
          description={bootError || "This QR link is invalid or the restaurant is currently offline."}
        />
      </div>
    );
  }

  const { restaurant, table, session, browseOnly } = boot;
  const currency = restaurant.currencyCode || "INR";
  const mealPeriod = getMealPeriod(restaurant.timezone);
  const orderingLocked = browseOnly || Boolean(bill);

  return (
    <div className="pp-shell">
      <header className="pp-header">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <span className="pp-brand-mark" aria-hidden="true">
            <i className="bi bi-shop-window" />
          </span>
          <div className="min-w-0">
            <div className="fw-bold text-white text-truncate">{restaurant.name}</div>
            <div className="small text-white-50" style={{ fontSize: "0.75rem" }}>
              Table {table.tableCode} • {mealPeriod} {session ? `• ${session.sessionCode}` : ""}
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          {!browseOnly && (
            <span className="pp-role-pill d-none d-sm-inline-flex align-items-center gap-1">
              <span
                className="rounded-circle"
                style={{ width: 6, height: 6, background: liveConnected ? "#22c55e" : "#f59e0b" }}
              />
              {liveConnected ? "Live" : "Syncing"}
            </span>
          )}
          {!orderingLocked && (
            <button
              type="button"
              className="btn btn-sm pp-btn-primary d-inline-flex align-items-center gap-1"
              onClick={() => setShowCart(true)}
            >
              <i className="bi bi-bag" aria-hidden="true" />
              <span className="pp-tabular">{cartCount > 0 ? `${cartCount} • ${formatMoney(cartTotal, currency)}` : "Cart"}</span>
            </button>
          )}
        </div>
      </header>

      <main className="pp-main">
        <div className="pp-main-inner">
          {browseOnly && (
            <div className="alert alert-info mb-3 small">
              <i className="bi bi-info-circle me-2" aria-hidden="true" />
              <strong>Menu Preview Mode:</strong> Please ask your waiter to activate Table {table.tableCode} to start ordering.
            </div>
          )}

          {/* TABS */}
          <div className="d-flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Dining sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "MENU"}
              className={`pp-chip ${tab === "MENU" ? "active" : ""}`}
              onClick={() => setTab("MENU")}
            >
              <i className="bi bi-book" aria-hidden="true" /> Menu
            </button>
            {!browseOnly && (
              <>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "ORDERS"}
                  className={`pp-chip ${tab === "ORDERS" ? "active" : ""}`}
                  onClick={() => setTab("ORDERS")}
                >
                  <i className="bi bi-fire" aria-hidden="true" /> Placed Orders ({sessionKots.kots.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "BILL"}
                  className={`pp-chip ${tab === "BILL" ? "active" : ""}`}
                  onClick={() => setTab("BILL")}
                >
                  <i className="bi bi-receipt" aria-hidden="true" />{" "}
                  {bill ? `Bill (${bill.paymentStatus})` : `Finish ${mealPeriod}`}
                </button>
              </>
            )}
          </div>

          {tab === "MENU" && (
            <>
              <MenuFilterBar
                searchText={searchText}
                onSearchChange={setSearchText}
                categories={catalog.categories}
                categoryId={categoryId}
                onCategoryChange={setCategoryId}
                subCategories={catalog.subCategories}
                subCategoryId={subCategoryId}
                onSubCategoryChange={setSubCategoryId}
                onReset={() => {
                  setSearchText("");
                  setCategoryId(null);
                  setSubCategoryId("");
                }}
              />

              {filteredItems.length === 0 ? (
                <EmptyState
                  icon="bi-search"
                  title="No dishes found"
                  description="Try clearing your search or picking another course."
                />
              ) : (
                <div className="row g-3 pb-5">
                  {filteredItems.map((item) => {
                    const qty = cart.find((c) => c.id === item.id)?.quantity || 0;
                    return (
                      <div key={item.id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                        <article className="pp-card h-100 d-flex flex-column overflow-hidden">
                          <div className="pp-menu-img-wrap">
                            <SafeImage
                              src={item.imageUrl ? `${API_BASE_URL}${item.imageUrl}` : ""}
                              alt={item.name}
                              className="pp-menu-img"
                            />
                          </div>
                          <div className="p-3 d-flex flex-column flex-grow-1">
                            <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                              <h2 className="h6 fw-bold mb-0">{item.name}</h2>
                              <span className="fw-bold text-success pp-tabular text-nowrap">
                                {formatMoney(item.price, currency)}
                              </span>
                            </div>
                            <div className="d-flex flex-wrap gap-1 mb-2">
                              <DietaryBadge dietaryType={item.dietaryType} />
                              <span className="pp-badge pp-badge-neutral">{item.subCategory?.name}</span>
                              <span className="pp-badge pp-badge-neutral">~{item.prepTimeMinutes}m</span>
                            </div>
                            <p className="small text-muted pp-line-clamp-2 mb-3 flex-grow-1">
                              {item.description || "Prepared fresh to order."}
                            </p>
                            {!orderingLocked && (
                              <div className="mt-auto">
                                {qty === 0 ? (
                                  <button
                                    type="button"
                                    className="btn btn-outline-success w-100 fw-semibold"
                                    onClick={() => updateCartQty(item, 1)}
                                  >
                                    <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                                    {sessionKots.kots.length > 0 ? "Add Extra" : "Add"}
                                  </button>
                                ) : (
                                  <div className="d-flex justify-content-between align-items-center border border-success rounded-3 px-2 py-1 bg-success-subtle">
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-light fw-bold"
                                      onClick={() => updateCartQty(item, -1)}
                                    >
                                      −
                                    </button>
                                    <span className="fw-bold text-success pp-tabular">{qty}</span>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-success fw-bold"
                                      onClick={() => updateCartQty(item, 1)}
                                    >
                                      +
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "ORDERS" && (
            <div className="d-flex flex-column gap-3 pb-5">
              <div className="alert alert-light border small d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                <span>
                  <i className="bi bi-lock me-1" aria-hidden="true" />
                  Placed kitchen orders cannot be edited. Need extra dishes? Tap <strong>Add Extra Items</strong>.
                </span>
                {!bill && (
                  <button type="button" className="btn btn-sm pp-btn-primary" onClick={() => setTab("MENU")}>
                    + Add Extra Items
                  </button>
                )}
              </div>

              {sessionKots.kots.length === 0 ? (
                <EmptyState
                  icon="bi-basket"
                  title="No orders placed yet"
                  description="Pick dishes from the menu to send your first order to the kitchen."
                  action={
                    <button type="button" className="btn pp-btn-primary btn-sm" onClick={() => setTab("MENU")}>
                      Browse Menu
                    </button>
                  }
                />
              ) : (
                <>
                  {sessionKots.kots.map((kot) => (
                    <div key={kot.id} className="pp-card p-3">
                      <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                        <div>
                          <span className="fw-bold pp-tabular">Order Batch #{kot.kotNumber}</span>
                          <span className="text-muted small ms-2">
                            via {kot.placedByRole === "WAITER" ? "Waiter" : "QR Menu"}
                          </span>
                        </div>
                        <StatusBadge status={kot.status} />
                      </div>
                      <ul className="list-unstyled mb-2 small">
                        {kot.items.map((i) => (
                          <li key={i.id} className="d-flex justify-content-between py-1">
                            <span>
                              <strong>{i.quantity}×</strong> {i.menuName}
                              {i.notes && <em className="text-muted ms-2">({i.notes})</em>}
                            </span>
                            <span className="pp-tabular">{formatMoney(i.lineTotal, currency)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="text-end fw-semibold small text-success pp-tabular">
                        Batch Subtotal: {formatMoney(kot.subtotalAmount, currency)}
                      </div>
                    </div>
                  ))}

                  {!bill && (
                    <div className="pp-card p-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
                      <div>
                        <div className="small text-muted">Current Running Total (before tax/discounts)</div>
                        <div className="h5 fw-bold text-success mb-0 pp-tabular">
                          {formatMoney(sessionKots.runningSubtotal, currency)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn pp-btn-primary"
                        disabled={finishing}
                        onClick={() => (hasCookingKots ? setShowCookConfirm(true) : handleFinishMeal())}
                      >
                        <i className="bi bi-check2-all me-1" aria-hidden="true" />
                        Finish {mealPeriod} &amp; Get Bill
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "BILL" && (
            <div className="row justify-content-center pb-5">
              <div className="col-12 col-md-8 col-lg-6">
                {!bill ? (
                  <div className="pp-card p-4 text-center">
                    <h2 className="h5 fw-bold mb-2">Ready to Finish Your {mealPeriod}?</h2>
                    <p className="text-muted small mb-3">
                      Finishing combines all your table orders into one consolidated bill so you can pay on mobile or at the counter.
                    </p>
                    <div className="h4 fw-bold text-success mb-4 pp-tabular">
                      Running Subtotal: {formatMoney(sessionKots.runningSubtotal, currency)}
                    </div>
                    <button
                      type="button"
                      className="btn pp-btn-primary px-4"
                      disabled={finishing || sessionKots.kots.length === 0}
                      onClick={() => (hasCookingKots ? setShowCookConfirm(true) : handleFinishMeal())}
                    >
                      {finishing ? "Generating Bill..." : `Finish ${mealPeriod} & View Bill`}
                    </button>
                  </div>
                ) : (
                  <div className="pp-card p-4 shadow-sm">
                    <div className="d-flex justify-content-between align-items-start pb-3 mb-3 border-bottom">
                      <div>
                        <div className="fw-bold h5 mb-0 pp-tabular">{bill.billNumber}</div>
                        <div className="small text-muted">Table {bill.tableCode}</div>
                      </div>
                      <StatusBadge status={bill.paymentStatus} />
                    </div>

                    <div className="d-flex flex-column gap-2 small mb-3">
                      <div className="d-flex justify-content-between">
                        <span className="text-secondary">Food Subtotal</span>
                        <span className="pp-tabular">{formatMoney(bill.subtotalAmount, currency)}</span>
                      </div>
                      <div className="d-flex justify-content-between">
                        <span className="text-secondary">Tax ({bill.taxRate}%)</span>
                        <span className="pp-tabular">{formatMoney(bill.taxAmount, currency)}</span>
                      </div>
                      {bill.discountAmount > 0 && (
                        <div className="d-flex justify-content-between text-success">
                          <span>Discount</span>
                          <span className="pp-tabular">− {formatMoney(bill.discountAmount, currency)}</span>
                        </div>
                      )}
                    </div>

                    <div className="d-flex justify-content-between align-items-center pt-3 border-top mb-4">
                      <span className="fw-bold fs-5">Net Payable</span>
                      <span className="fw-bold fs-4 text-success pp-tabular">
                        {formatMoney(bill.netAmount, currency)}
                      </span>
                    </div>

                    {bill.paymentStatus === "UNPAID" && (
                      <div className="d-flex flex-column gap-2">
                        <button
                          type="button"
                          className="btn pp-btn-primary"
                          disabled={paying}
                          onClick={() => handlePayOnline("UPI")}
                        >
                          <i className="bi bi-phone me-2" aria-hidden="true" />
                          Pay {formatMoney(bill.netAmount, currency)} Online (UPI / Card)
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={paying}
                          onClick={handlePayAtCounter}
                        >
                          <i className="bi bi-cash-coin me-2" aria-hidden="true" />
                          Pay at Counter
                        </button>
                      </div>
                    )}

                    {bill.paymentStatus === "COUNTER_PENDING" && (
                      <div className="alert alert-warning small mb-0 text-center">
                        <i className="bi bi-cash-coin me-1" aria-hidden="true" />
                        Counter notified! Please pay <strong>{formatMoney(bill.netAmount, currency)}</strong> at the billing desk.
                      </div>
                    )}

                    {bill.paymentStatus === "PAID" && (
                      <div className="d-flex flex-column gap-3">
                        <div className="alert alert-success small mb-0 text-center">
                          <i className="bi bi-check-circle-fill me-1" aria-hidden="true" />
                          Paid via {bill.paymentMethod || "ONLINE"}. Thank you for visiting {restaurant.name}!
                        </div>

                        {!feedbackSent ? (
                          <form onSubmit={handleFeedback} className="pt-3 border-top">
                            <div className="fw-semibold small text-center mb-2">How was your {mealPeriod.toLowerCase()}?</div>
                            <div className="d-flex justify-content-center gap-2 mb-2">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  className="btn p-1 border-0 bg-transparent fs-4"
                                  style={{ color: rating >= s ? "#f59e0b" : "#cbd5e1" }}
                                  onClick={() => setRating(s)}
                                  aria-label={`Rate ${s} stars`}
                                >
                                  <i className={`bi ${rating >= s ? "bi-star-fill" : "bi-star"}`} />
                                </button>
                              ))}
                            </div>
                            <textarea
                              className="form-control form-control-sm mb-2"
                              rows={2}
                              placeholder="Optional comments..."
                              value={comments}
                              onChange={(e) => setComments(e.target.value)}
                            />
                            <button type="submit" className="btn btn-sm pp-btn-primary w-100">
                              Submit Feedback
                            </button>
                          </form>
                        ) : (
                          <div className="text-center small text-success fw-semibold">Feedback received — thank you!</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* STICKY MOBILE CART BAR */}
      {cart.length > 0 && !showCart && !orderingLocked && (
        <div className="position-fixed bottom-0 start-0 end-0 p-3 d-md-none" style={{ zIndex: 1020 }}>
          <button
            type="button"
            className="btn pp-btn-primary w-100 shadow-lg d-flex justify-content-between align-items-center px-3 py-2"
            onClick={() => setShowCart(true)}
          >
            <span>{cartCount} items ready</span>
            <span className="fw-bold pp-tabular">
              Review &amp; Send • {formatMoney(cartTotal, currency)} →
            </span>
          </button>
        </div>
      )}

      {/* CART DRAWER */}
      <dialog
        ref={cartDrawerRef}
        className="pp-drawer-right"
        onCancel={(e) => {
          e.preventDefault();
          setShowCart(false);
        }}
      >
        <div className="pp-dialog-header">
          <div>
            <h2 className="h5 fw-bold mb-0">Table {table.tableCode} Order</h2>
            <div className="small text-muted">Sent directly to {restaurant.name} kitchen</div>
          </div>
          <button type="button" className="btn-close" aria-label="Close cart" onClick={() => setShowCart(false)} />
        </div>

        <div className="pp-dialog-body">
          {cart.length === 0 ? (
            <EmptyState icon="bi-bag" title="Cart is empty" description="Add dishes from the menu." />
          ) : (
            <div className="d-flex flex-column gap-3">
              {cart.map((item) => (
                <div key={item.id} className="pp-card p-3">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <div className="fw-bold small">{item.name}</div>
                      <div className="small text-muted pp-tabular">{formatMoney(item.price, currency)}</div>
                    </div>
                    <div className="d-inline-flex align-items-center gap-2 border rounded-3 px-2 py-1 bg-light">
                      <button
                        type="button"
                        className="btn btn-sm btn-light border-0 fw-bold py-0 px-2"
                        onClick={() => updateCartQty(item, -1)}
                      >
                        −
                      </button>
                      <span className="fw-bold small pp-tabular">{item.quantity}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-success fw-bold py-0 px-2"
                        onClick={() => updateCartQty(item, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Cooking note (e.g. less spicy)..."
                    value={item.notes}
                    onChange={(e) => updateNotes(item.id, e.target.value)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-3 border-top bg-light">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-medium">Batch Subtotal</span>
              <span className="h5 fw-bold text-success mb-0 pp-tabular">{formatMoney(cartTotal, currency)}</span>
            </div>
            <button type="button" className="btn pp-btn-primary w-100" onClick={placeKot} disabled={placingKot}>
              {placingKot ? "Sending to Kitchen..." : "Confirm & Place Order"}
            </button>
          </div>
        )}
      </dialog>

      <ConfirmDialog
        open={showCookConfirm}
        title="Some items are still cooking"
        variant="primary"
        message="You have dishes currently pending or being prepared. Once you finish your meal, no extra items can be added. Proceed to generate your bill?"
        confirmLabel={`Yes, Finish ${mealPeriod}`}
        loading={finishing}
        onConfirm={handleFinishMeal}
        onCancel={() => setShowCookConfirm(false)}
      />
    </div>
  );
}

export default GuestDiningPage;
