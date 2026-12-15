function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-start align-items-sm-center gap-3 mb-4">
      <div>
        <h1 className="h4 fw-bold mb-1" style={{ letterSpacing: "-0.02em" }}>
          {title}
        </h1>
        {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap align-items-center gap-2">{actions}</div>}
    </div>
  );
}

export default PageHeader;
