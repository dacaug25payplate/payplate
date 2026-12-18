function EmptyState({ icon = "bi-inbox", title, description, action }) {
  return (
    <div className="pp-card text-center py-5 px-3">
      <div
        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
        style={{
          width: "56px",
          height: "56px",
          backgroundColor: "var(--pp-surface-muted)",
          color: "var(--pp-text-muted)"
        }}
      >
        <i className={`bi ${icon} fs-4`} aria-hidden="true" />
      </div>
      <h2 className="h6 fw-bold mb-1">{title}</h2>
      {description && (
        <p className="text-muted small mb-3 mx-auto" style={{ maxWidth: "380px" }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

export default EmptyState;
