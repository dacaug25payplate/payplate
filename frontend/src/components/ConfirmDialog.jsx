import ModalDialog from "./ModalDialog";

/**
 * Accessible confirmation dialog for destructive or important actions.
 */
function ConfirmDialog({
  open,
  title = "Confirm Action",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel
}) {
  return (
    <ModalDialog
      open={open}
      onClose={loading ? undefined : onCancel}
      title={title}
      size="sm"
      titleId="pp-confirm-title"
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onCancel}
            disabled={loading}
            autoFocus
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-${variant}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                Processing...
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </>
      }
    >
      <p className="mb-0 text-secondary">{message}</p>
    </ModalDialog>
  );
}

export default ConfirmDialog;
