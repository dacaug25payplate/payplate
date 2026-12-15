const STATUS_STYLES = {
  PENDING: { cls: "pp-badge-pending", label: "Pending", icon: "bi-clock" },
  IN_PREPARATION: { cls: "pp-badge-prep", label: "In Preparation", icon: "bi-fire" },
  READY: { cls: "pp-badge-ready", label: "Ready", icon: "bi-check2-circle" },
  DELIVERED: { cls: "pp-badge-delivered", label: "Delivered", icon: "bi-bag-check" },
  PAID: { cls: "pp-badge-paid", label: "Paid", icon: "bi-check-circle-fill" },
  UNPAID: { cls: "pp-badge-unpaid", label: "Unpaid", icon: "bi-hourglass-split" },
  NO_BILL: { cls: "pp-badge-neutral", label: "No Bill", icon: "bi-receipt" }
};

export function StatusBadge({ status, className = "" }) {
  const key = status || "NO_BILL";
  const cfg = STATUS_STYLES[key] || {
    cls: "pp-badge-neutral",
    label: status || "Unknown",
    icon: "bi-circle"
  };

  return (
    <span className={`pp-badge ${cfg.cls} ${className}`}>
      <i className={`bi ${cfg.icon}`} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function CategoryBadge({ category }) {
  if (!category?.categoryname) return null;
  const isVeg = category.categoryid === 1 || category.categoryname.toLowerCase() === "veg";
  return (
    <span className={`pp-badge ${isVeg ? "pp-badge-ready" : "bg-danger-subtle text-danger"}`}>
      <i
        className={`bi ${isVeg ? "bi-circle-fill" : "bi-triangle-fill"}`}
        style={{ fontSize: "0.55rem" }}
        aria-hidden="true"
      />
      <span>{category.categoryname}</span>
    </span>
  );
}
