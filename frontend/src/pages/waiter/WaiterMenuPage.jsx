import { useEffect, useMemo, useState } from "react";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import { formatMoney } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import MenuFilterBar from "../../components/MenuFilterBar";
import SafeImage from "../../components/SafeImage";
import { DietaryBadge, StatusBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

function WaiterMenuPage() {
  const [catalog, setCatalog] = useState({ categories: [], subCategories: [], items: [] });
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [subCategoryId, setSubCategoryId] = useState("");

  useEffect(() => {
    api
      .get("/api/v1/menu/catalog")
      .then((res) => setCatalog(res.data))
      .catch(() => toastr.error("Unable to load menu."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return catalog.items.filter(
      (i) =>
        (!q || i.name.toLowerCase().includes(q) || i.description?.toLowerCase().includes(q)) &&
        (categoryId === null || i.category?.id === categoryId) &&
        (subCategoryId === "" || i.subCategory?.id === subCategoryId)
    );
  }, [catalog.items, searchText, categoryId, subCategoryId]);

  return (
    <div>
      <PageHeader title="Menu Reference" subtitle="Read-only dish list and live availability for table service." />

      <MenuFilterBar
        searchText={searchText}
        onSearchChange={setSearchText}
        categories={catalog.categories}
        categoryId={categoryId}
        onCategoryChange={setCategoryId}
        subCategories={catalog.subCategories}
        subCategoryId={subCategoryId}
        onSubCategoryChange={setSubCategoryId}
        onReset={() => {
          setSearchText("");
          setCategoryId(null);
          setSubCategoryId("");
        }}
      />

      {loading ? (
        <CardGridSkeleton count={8} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="bi-search" title="No dishes match your filters" />
      ) : (
        <div className="row g-3">
          {filtered.map((item) => (
            <div key={item.id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
              <article className="pp-card h-100 d-flex flex-column overflow-hidden">
                <div className="pp-menu-img-wrap">
                  <SafeImage
                    src={item.imageUrl ? `${API_BASE_URL}${item.imageUrl}` : ""}
                    alt={item.name}
                    className="pp-menu-img"
                  />
                </div>
                <div className="p-3 d-flex flex-column flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <h2 className="h6 fw-bold mb-0">{item.name}</h2>
                    <span className="fw-bold text-success pp-tabular">{formatMoney(item.price)}</span>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mb-2">
                    <DietaryBadge dietaryType={item.dietaryType} />
                    <StatusBadge status={item.available ? "ACTIVE" : "VOIDED"} />
                  </div>
                  <p className="small text-muted pp-line-clamp-2 mb-0">{item.description || "—"}</p>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default WaiterMenuPage;
