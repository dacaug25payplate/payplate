import { useEffect, useRef } from "react";

/**
 * Accessible native <dialog> modal wrapper.
 * Provides Escape key dismissal, backdrop click dismissal, focus containment, and scroll lock via showModal().
 */
function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  titleId = "pp-modal-title"
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancel = (e) => {
    e.preventDefault();
    onClose?.();
  };

  const handlePointerDown = (e) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (clickedOutside) {
      onClose?.();
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className={`pp-dialog ${size === "sm" ? "pp-dialog-sm" : ""}`}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handlePointerDown}
    >
      <div className="pp-dialog-header">
        <div>
          <h2 id={titleId} className="h5 fw-bold mb-0">
            {title}
          </h2>
          {subtitle && <div className="small text-muted mt-1">{subtitle}</div>}
        </div>
        <button
          type="button"
          className="btn-close"
          aria-label="Close dialog"
          onClick={onClose}
        />
      </div>

      <div className="pp-dialog-body">{children}</div>

      {footer && <div className="pp-dialog-footer">{footer}</div>}
    </dialog>
  );
}

export default ModalDialog;
