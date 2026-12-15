export function CardGridSkeleton({ count = 8 }) {
  return (
    <div className="row g-3 g-md-4" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="col-12 col-sm-6 col-lg-4 col-xl-3">
          <div className="pp-card overflow-hidden p-3">
            <div className="pp-skeleton mb-3" style={{ height: "150px" }} />
            <div className="pp-skeleton mb-2" style={{ height: "18px", width: "70%" }} />
            <div className="pp-skeleton mb-3" style={{ height: "14px", width: "90%" }} />
            <div className="pp-skeleton" style={{ height: "34px", width: "100%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="d-flex flex-column gap-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="pp-card p-3">
          <div className="d-flex justify-content-between align-items-center gap-3">
            <div className="flex-grow-1">
              <div className="pp-skeleton mb-2" style={{ height: "18px", width: "40%" }} />
              <div className="pp-skeleton" style={{ height: "14px", width: "65%" }} />
            </div>
            <div className="pp-skeleton" style={{ height: "28px", width: "84px" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
