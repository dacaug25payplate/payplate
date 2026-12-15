import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import MenuFilterBar from "../../components/MenuFilterBar";
import SafeImage from "../../components/SafeImage";
import { CategoryBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

function UserViewmenu() {
  const [menuList, setMenuList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);

  const [searchText, setSearchText] = useState("");
  const [categoryid, setCategoryId] = useState(null);
  const [subcategoryid, setSubCategoryId] = useState("");

  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);

  const [tables, setTables] = useState([]);
  const [selectedTableId, setSelectedTableId] = useState("");
  const [tableError, setTableError] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const cartDrawerRef = useRef(null);
  const navigate = useNavigate();

  const loggedInUser = useSelector((state) => state.user.user);
  const userId = loggedInUser?.userid;

  const fetchTables = () => {
    api
      .get("/orders/servingTables")
      .then((res) => setTables(res.data))
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/Menu/getAllCategory"),
      api.get("/Menu/getAllSubCategory"),
      api.get("/Menu/getAllMenu")
    ])
      .then(([catRes, subRes, menuRes]) => {
        if (!active) return;
        setCategories(catRes.data);
        setSubCategories(subRes.data);
        setMenuList(menuRes.data);
      })
      .catch(() => {
        if (active) toastr.error("Unable to load menu items right now.");
      })
      .finally(() => {
        if (active) setLoadingMenu(false);
      });

    fetchTables();
    return () => {
      active = false;
    };
  }, []);

  // Sync native <dialog> cart drawer
  useEffect(() => {
    const drawer = cartDrawerRef.current;
    if (!drawer) return;
    if (showCart && !drawer.open) {
      drawer.showModal();
    } else if (!showCart && drawer.open) {
      drawer.close();
    }
  }, [showCart]);

  const handleDrawerBackdrop = (e) => {
    const drawer = cartDrawerRef.current;
    if (!drawer) return;
    const rect = drawer.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      setShowCart(false);
    }
  };

  const filteredMenu = menuList.filter((menu) => {
    const q = searchText.trim().toLowerCase();
    return (
      (!q ||
        menu.menuname?.toLowerCase().includes(q) ||
        menu.description?.toLowerCase().includes(q) ||
        menu.category?.categoryname?.toLowerCase().includes(q) ||
        menu.subCategory?.subcategoryname?.toLowerCase().includes(q)) &&
      (categoryid === null || menu.category?.categoryid === categoryid) &&
      (subcategoryid === "" || menu.subCategory?.subcategoryid === Number(subcategoryid))
    );
  });

  // Cart Operations
  const addItem = (menu) => {
    setCart((prev) => {
      const item = prev.find((i) => i.menuid === menu.menuid);
      if (item) {
        return prev.map((i) =>
          i.menuid === menu.menuid
            ? { ...i, quantity: i.quantity + 1, totalPrice: (i.quantity + 1) * i.price }
            : i
        );
      }
      return [
        ...prev,
        {
          menuid: menu.menuid,
          menuname: menu.menuname,
          price: menu.price,
          imageUrl: menu.imageUrl,
          quantity: 1,
          totalPrice: menu.price
        }
      ];
    });
  };

  const increase = (id) => {
    setCart((prev) =>
      prev.map((i) =>
        i.menuid === id
          ? { ...i, quantity: i.quantity + 1, totalPrice: (i.quantity + 1) * i.price }
          : i
      )
    );
  };

  const decrease = (id) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.menuid === id
            ? { ...i, quantity: i.quantity - 1, totalPrice: (i.quantity - 1) * i.price }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (id) => {
    setCart((prev) => prev.filter((i) => i.menuid !== id));
  };

  const getQty = (id) => cart.find((i) => i.menuid === id)?.quantity || 0;
  const totalItemsCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalAmount = cart.reduce((sum, i) => sum + Number(i.totalPrice || 0), 0);
  const availableTables = tables.filter((t) => t.status?.toUpperCase() === "AVAILABLE");

  const confirmOrder = async () => {
    if (!userId) {
      toastr.error("Session expired. Please sign in again.");
      return;
    }
    if (!selectedTableId) {
      setTableError("Please select an available table before placing your order.");
      return;
    }
    if (cart.length === 0) {
      toastr.warning("Your cart is empty.");
      return;
    }

    const orderData = {
      userid: userId,
      tableid: selectedTableId,
      orderItems: cart.map((item) => ({
        menuid: item.menuid,
        quantity: item.quantity,
        totaldishprice: item.totalPrice
      }))
    };

    setSubmittingOrder(true);
    try {
      await api.post("/orders/confirm", orderData);
      toastr.success("Order placed! The kitchen has received your order.");
      setCart([]);
      setSelectedTableId("");
      setTableError("");
      setShowCart(false);
      fetchTables();
      navigate("/user/vieworder");
    } catch (err) {
      console.error(err);
      const msg =
        typeof err.response?.data === "string"
          ? err.response.data
          : "Order failed. Please try again.";
      toastr.error(msg);
      fetchTables();
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Explore Our Menu"
        subtitle="Select dishes to add to your table order."
        actions={
          <button
            type="button"
            className="btn pp-btn-primary position-relative d-inline-flex align-items-center gap-2"
            onClick={() => setShowCart(true)}
            aria-label={`Open cart, ${totalItemsCount} items`}
          >
            <i className="bi bi-bag" aria-hidden="true" />
            <span>Cart</span>
            {totalItemsCount > 0 && (
              <span className="badge bg-white text-dark rounded-pill pp-tabular">
                {totalItemsCount} • ₹{totalAmount.toFixed(0)}
              </span>
            )}
          </button>
        }
      />

      <MenuFilterBar
        searchText={searchText}
        onSearchChange={setSearchText}
        categories={categories}
        categoryid={categoryid}
        onCategoryChange={setCategoryId}
        subCategories={subCategories}
        subcategoryid={subcategoryid}
        onSubCategoryChange={setSubCategoryId}
        onReset={() => {
          setSearchText("");
          setCategoryId(null);
          setSubCategoryId("");
        }}
      />

      {/* MENU GRID */}
      {loadingMenu ? (
        <CardGridSkeleton count={8} />
      ) : filteredMenu.length === 0 ? (
        <EmptyState
          icon="bi-search"
          title="No dishes match your filters"
          description="Try clearing your search or choosing a different category."
          action={
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => {
                setSearchText("");
                setCategoryId(null);
                setSubCategoryId("");
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="row g-3 g-md-4 pb-5">
          {filteredMenu.map((menu) => {
            const qty = getQty(menu.menuid);

            return (
              <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={menu.menuid}>
                <article className="pp-card h-100 d-flex flex-column overflow-hidden">
                  <div className="pp-menu-img-wrap">
                    <SafeImage
                      src={menu.imageUrl ? `${API_BASE_URL}${menu.imageUrl}` : ""}
                      alt={menu.menuname}
                      className="pp-menu-img"
                    />
                  </div>

                  <div className="p-3 d-flex flex-column flex-grow-1">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <h2 className="h6 fw-bold mb-0">{menu.menuname}</h2>
                      <span className="fw-bold text-success pp-tabular text-nowrap">
                        ₹{Number(menu.price || 0).toFixed(2)}
                      </span>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-1 mb-2">
                      <CategoryBadge category={menu.category} />
                      {menu.subCategory?.subcategoryname && (
                        <span className="pp-badge pp-badge-neutral">
                          {menu.subCategory.subcategoryname}
                        </span>
                      )}
                    </div>

                    <p className="small text-muted pp-line-clamp-2 mb-3 flex-grow-1">
                      {menu.description || "Freshly prepared to order."}
                    </p>

                    <div className="mt-auto">
                      {qty === 0 ? (
                        <button
                          type="button"
                          className="btn btn-outline-success w-100 fw-semibold"
                          onClick={() => addItem(menu)}
                        >
                          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                          Add to Order
                        </button>
                      ) : (
                        <div
                          className="d-flex justify-content-between align-items-center border border-success rounded-3 px-2 py-1 bg-success-subtle"
                          role="group"
                          aria-label={`Quantity controls for ${menu.menuname}`}
                        >
                          <button
                            type="button"
                            className="btn btn-sm btn-light fw-bold"
                            aria-label={`Decrease ${menu.menuname} quantity`}
                            onClick={() => decrease(menu.menuid)}
                          >
                            −
                          </button>
                          <span className="fw-bold text-success pp-tabular px-2">{qty}</span>
                          <button
                            type="button"
                            className="btn btn-sm btn-success fw-bold"
                            aria-label={`Increase ${menu.menuname} quantity`}
                            onClick={() => increase(menu.menuid)}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}

      {/* STICKY MOBILE CART BAR */}
      {cart.length > 0 && !showCart && (
        <div
          className="position-fixed bottom-0 start-0 end-0 p-3 d-md-none"
          style={{ zIndex: 1020, pointerEvents: "none" }}
        >
          <button
            type="button"
            className="btn pp-btn-primary w-100 shadow-lg d-flex justify-content-between align-items-center px-3 py-2"
            style={{ pointerEvents: "auto" }}
            onClick={() => setShowCart(true)}
          >
            <span className="fw-semibold">
              {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"} in cart
            </span>
            <span className="fw-bold pp-tabular">
              Review Order • ₹{totalAmount.toFixed(2)} <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      {/* SLIDE-OVER CART DRAWER */}
      <dialog
        ref={cartDrawerRef}
        className="pp-drawer-right"
        aria-labelledby="pp-cart-title"
        onCancel={(e) => {
          e.preventDefault();
          setShowCart(false);
        }}
        onClick={handleDrawerBackdrop}
      >
        <div className="pp-dialog-header">
          <div>
            <h2 id="pp-cart-title" className="h5 fw-bold mb-0">
              Your Order Cart
            </h2>
            <div className="small text-muted">
              {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"} selected
            </div>
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close cart"
            onClick={() => setShowCart(false)}
          />
        </div>

        <div className="pp-dialog-body">
          {cart.length === 0 ? (
            <EmptyState
              icon="bi-bag"
              title="Your cart is empty"
              description="Browse the menu and add dishes to start an order."
              action={
                <button
                  type="button"
                  className="btn pp-btn-primary btn-sm"
                  onClick={() => setShowCart(false)}
                >
                  Browse Menu
                </button>
              }
            />
          ) : (
            <div className="d-flex flex-column gap-3">
              {cart.map((item) => (
                <div key={item.menuid} className="pp-card p-2 p-sm-3">
                  <div className="d-flex gap-3 align-items-start">
                    <SafeImage
                      src={item.imageUrl ? `${API_BASE_URL}${item.imageUrl}` : ""}
                      alt={item.menuname}
                      className="rounded-3 flex-shrink-0"
                      style={{ width: "64px", height: "64px", objectFit: "cover" }}
                    />

                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div>
                          <div className="fw-bold small">{item.menuname}</div>
                          <div className="text-muted pp-tabular" style={{ fontSize: "0.78rem" }}>
                            ₹{Number(item.price).toFixed(2)} each
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger border-0"
                          aria-label={`Remove ${item.menuname} from cart`}
                          onClick={() => removeItem(item.menuid)}
                        >
                          <i className="bi bi-trash" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="d-flex justify-content-between align-items-center mt-2">
                        <div className="d-inline-flex align-items-center gap-2 border rounded-3 px-2 py-1 bg-light">
                          <button
                            type="button"
                            className="btn btn-sm btn-light border-0 fw-bold py-0 px-2"
                            aria-label={`Decrease ${item.menuname}`}
                            onClick={() => decrease(item.menuid)}
                          >
                            −
                          </button>
                          <span className="fw-bold small pp-tabular">{item.quantity}</span>
                          <button
                            type="button"
                            className="btn btn-sm btn-success fw-bold py-0 px-2"
                            aria-label={`Increase ${item.menuname}`}
                            onClick={() => increase(item.menuid)}
                          >
                            +
                          </button>
                        </div>

                        <span className="fw-bold text-success pp-tabular">
                          ₹{Number(item.totalPrice).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-3 border-top bg-light">
            <div className="mb-3">
              <label htmlFor="cart-table-select" className="form-label">
                Select Dining Table <span className="text-danger">*</span>
              </label>
              <select
                id="cart-table-select"
                className={`form-select ${tableError ? "is-invalid" : ""}`}
                value={selectedTableId}
                onChange={(e) => {
                  setSelectedTableId(e.target.value ? Number(e.target.value) : "");
                  setTableError("");
                }}
              >
                <option value="">Choose an available table</option>
                {availableTables.length === 0 ? (
                  <option disabled>No tables currently available</option>
                ) : (
                  availableTables.map((t) => (
                    <option key={t.tableid} value={t.tableid}>
                      Table {t.tableid}
                    </option>
                  ))
                )}
              </select>
              {tableError && <div className="invalid-feedback d-block">{tableError}</div>}
            </div>

            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-secondary fw-medium">Order Subtotal</span>
              <span className="h5 fw-bold text-success mb-0 pp-tabular">
                ₹{totalAmount.toFixed(2)}
              </span>
            </div>

            <button
              type="button"
              className="btn pp-btn-primary w-100"
              onClick={confirmOrder}
              disabled={submittingOrder}
            >
              {submittingOrder ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                  Placing Order...
                </>
              ) : (
                <>
                  <i className="bi bi-check-circle me-2" aria-hidden="true" />
                  Confirm &amp; Place Order
                </>
              )}
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}

export default UserViewmenu;
