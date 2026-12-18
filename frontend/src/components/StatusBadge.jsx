const STATUS_STYLES = {
  PENDING: { cls: "pp-badge-pending", label: "Pending", icon: "bi-clock" },
  IN_PREPARATION: { cls: "pp-badge-prep", label: "Preparing", icon: "bi-fire" },
  READY: { cls: "pp-badge-ready", label: "Ready", icon: "bi-check2-circle" },
  DELIVERED: { cls: "pp-badge-delivered", label: "Served", icon: "bi-bag-check" },
  VOIDED: { cls: "bg-danger-subtle text-danger", label: "Voided", icon: "bi-x-circle" },
  PAID: { cls: "pp-badge-paid", label: "Paid", icon: "bi-check-circle-fill" },
  UNPAID: { cls: "pp-badge-unpaid", label: "Unpaid", icon: "bi-hourglass-split" },
  COUNTER_PENDING: { cls: "bg-warning text-dark", label: "Pay at Counter", icon: "bi-cash-coin" },
  AVAILABLE: { cls: "pp-badge-ready", label: "Available", icon: "bi-check-circle" },
  OCCUPIED: { cls: "pp-badge-pending", label: "Occupied", icon: "bi-people-fill" },
  BILL_REQUESTED: { cls: "pp-badge-prep", label: "Bill Requested", icon: "bi-receipt" },
  CLEANING: { cls: "pp-badge-neutral", label: "Cleaning", icon: "bi-stars" },
  ACTIVE: { cls: "pp-badge-ready", label: "Active", icon: "bi-check-circle" },
  SUSPENDED: { cls: "bg-danger-subtle text-danger", label: "Suspended", icon: "bi-slash-circle" },
  NO_BILL: { cls: "pp-badge-neutral", label: "Active Tab", icon: "bi-receipt" }
};

export function StatusBadge({ status, className = "" }) {
  const cfg = STATUS_STYLES[status] || {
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

const DIETARY_STYLES = {
  VEG: { cls: "pp-badge-ready", icon: "bi-circle-fill", label: "Veg" },
  VEGAN: { cls: "pp-badge-ready", icon: "bi-leaf-fill", label: "Vegan" },
  EGG: { cls: "pp-badge-pending", icon: "bi-circle-fill", label: "Egg" },
  NON_VEG: { cls: "bg-danger-subtle text-danger", icon: "bi-triangle-fill", label: "Non-Veg" }
};

export function DietaryBadge({ dietaryType }) {
  const cfg = DIETARY_STYLES[dietaryType];
  if (!cfg) return null;
  return (
    <span className={`pp-badge ${cfg.cls}`}>
      <i className={`bi ${cfg.icon}`} style={{ fontSize: "0.55rem" }} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
