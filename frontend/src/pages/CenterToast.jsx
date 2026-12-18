import { useEffect, useState } from "react";

const TYPE_META = {
  success: {
    icon: "bi-check-circle-fill",
    colorClass: "text-success",
    title: "Success"
  },
  error: {
    icon: "bi-exclamation-octagon-fill",
    colorClass: "text-danger",
    title: "Error"
  },
  warning: {
    icon: "bi-exclamation-triangle-fill",
    colorClass: "text-warning",
    title: "Warning"
  },
  info: {
    icon: "bi-info-circle-fill",
    colorClass: "text-primary",
    title: "Info"
  }
};

function ToastItem({ toast, onDismiss }) {
  const [paused, setPaused] = useState(false);
  const meta = TYPE_META[toast.type] || TYPE_META.info;

  useEffect(() => {
    if (paused) return;
    const duration = toast.type === "error" ? 6000 : 4000;
    const timer = setTimeout(() => onDismiss(toast.id), duration);
    return () => clearTimeout(timer);
  }, [paused, toast.id, toast.type, onDismiss]);

  return (
    <div
      className={`pp-toast pp-toast-${toast.type || "info"}`}
      role={toast.type === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <i className={`bi ${meta.icon} ${meta.colorClass} fs-5 flex-shrink-0 mt-1`} aria-hidden="true" />
      <div className="flex-grow-1 min-w-0">
        <div className="fw-semibold small text-body">{meta.title}</div>
        <div className="small text-secondary text-break">{toast.message}</div>
      </div>
      <button
        type="button"
        className="btn-close btn-sm flex-shrink-0 mt-1"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
      />
    </div>
  );
}

/**
 * Non-blocking, stackable toast notification container.
 * Keeps compatibility with App.jsx's single-toast or list-based usage.
 */
function CenterToast({ toasts = [], show, type, message, onClose, onDismiss }) {
  const activeToasts =
    toasts.length > 0
      ? toasts
      : show && message
        ? [{ id: "legacy", type: type || "info", message }]
        : [];

  if (activeToasts.length === 0) return null;

  return (
    <div
      className="pp-toast-region"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {activeToasts.map((t) => (
        <ToastItem
          key={t.id}
          toast={t}
          onDismiss={(id) => {
            if (onDismiss) onDismiss(id);
            else if (onClose) onClose();
          }}
        />
      ))}
    </div>
  );
}

export default CenterToast;
