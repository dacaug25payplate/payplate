/**
 * Reusable search + category chips + subcategory dropdown filter bar for menu pages.
 */
function MenuFilterBar({
  searchText,
  onSearchChange,
  categories,
  categoryid,
  onCategoryChange,
  subCategories,
  subcategoryid,
  onSubCategoryChange,
  onReset
}) {
  const hasFilters = Boolean(searchText || categoryid !== null || subcategoryid !== "");

  return (
    <div className="pp-card p-3 mb-4">
      <div className="row g-3 align-items-center">
        {/* Search Input */}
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
              placeholder="Search dishes, categories, or styles..."
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>

        {/* Subcategory Select */}
        <div className="col-12 col-sm-6 col-md-4 col-lg-4">
          <label htmlFor="menu-subcategory-select" className="visually-hidden">
            Filter by subcategory
          </label>
          <select
            id="menu-subcategory-select"
            className="form-select"
            value={subcategoryid}
            onChange={(e) => onSubCategoryChange(e.target.value)}
          >
            <option value="">All Subcategories</option>
            {subCategories.map((sc) => (
              <option key={sc.subcategoryid} value={sc.subcategoryid}>
                {sc.subcategoryname}
              </option>
            ))}
          </select>
        </div>

        {/* Reset Filters */}
        <div className="col-12 col-sm-6 col-md-2 col-lg-3 text-sm-end">
          {hasFilters && (
            <button
              type="button"
              className="btn btn-outline-secondary w-100 w-sm-auto"
              onClick={onReset}
            >
              <i className="bi bi-x-circle me-1" aria-hidden="true" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Category Chips */}
      {categories.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top" role="group" aria-label="Category filter">
          <button
            type="button"
            className={`pp-chip ${categoryid === null ? "active" : ""}`}
            aria-pressed={categoryid === null}
            onClick={() => onCategoryChange(null)}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = categoryid === cat.categoryid;
            return (
              <button
                key={cat.categoryid}
                type="button"
                className={`pp-chip ${active ? "active" : ""}`}
                aria-pressed={active}
                onClick={() => onCategoryChange(active ? null : cat.categoryid)}
              >
                {cat.categoryname}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MenuFilterBar;
