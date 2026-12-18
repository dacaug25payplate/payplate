function MenuFilterBar({
  searchText,
  onSearchChange,
  categories,
  categoryId,
  onCategoryChange,
  subCategories,
  subCategoryId,
  onSubCategoryChange,
  onReset
}) {
  const hasFilters = Boolean(searchText || categoryId !== null || subCategoryId !== "");

  return (
    <div className="pp-card p-3 mb-4">
      <div className="row g-3 align-items-center">
        <div className="col-12 col-md-6 col-lg-5">
          <label htmlFor="menu-search-input" className="visually-hidden">
            Search menu items
          </label>
          <div className="input-group">
            <span className="input-group-text bg-white border-end-0 text-muted">
              <i className="bi bi-search" aria-hidden="true" />
            </span>
            <input
              id="menu-search-input"
              type="search"
              className="form-control border-start-0"
              placeholder="Search dishes, categories, or descriptions..."
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-4 col-lg-4">
          <label htmlFor="menu-subcategory-select" className="visually-hidden">
            Filter by subcategory
          </label>
          <select
            id="menu-subcategory-select"
            className="form-select"
            value={subCategoryId}
            onChange={(e) => onSubCategoryChange(e.target.value)}
          >
            <option value="">All Courses</option>
            {subCategories.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-sm-6 col-md-2 col-lg-3 text-sm-end">
          {hasFilters && (
            <button type="button" className="btn btn-outline-secondary w-100 w-sm-auto" onClick={onReset}>
              <i className="bi bi-x-circle me-1" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>

      {categories.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top" role="group" aria-label="Category filter">
          <button
            type="button"
            className={`pp-chip ${categoryId === null ? "active" : ""}`}
            aria-pressed={categoryId === null}
            onClick={() => onCategoryChange(null)}
          >
            All
          </button>
          {categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`pp-chip ${active ? "active" : ""}`}
                aria-pressed={active}
                onClick={() => onCategoryChange(active ? null : cat.id)}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MenuFilterBar;
