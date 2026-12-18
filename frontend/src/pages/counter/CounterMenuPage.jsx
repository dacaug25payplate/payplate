import { useCallback, useEffect, useMemo, useState } from "react";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import { formatMoney, getErrorMessage } from "../../lib/format";
import PageHeader from "../../components/PageHeader";
import MenuFilterBar from "../../components/MenuFilterBar";
import SafeImage from "../../components/SafeImage";
import { DietaryBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ModalDialog from "../../components/ModalDialog";
import ConfirmDialog from "../../components/ConfirmDialog";

function CounterMenuPage() {
  const [catalog, setCatalog] = useState({ categories: [], subCategories: [], items: [] });
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [categoryId, setCategoryId] = useState(null);
  const [subCategoryId, setSubCategoryId] = useState("");

  const [formModal, setFormModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [catRes, stRes] = await Promise.all([
        api.get("/api/v1/menu/manage/catalog"),
        api.get("/api/v1/restaurant/stations")
      ]);
      setCatalog(catRes.data);
      setStations(stRes.data);
    } catch {
      toastr.error("Failed to load menu catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setFormModal({
      id: null,
      name: "",
      description: "",
      price: "",
      categoryId: catalog.categories[0]?.id || "",
      subCategoryId: catalog.subCategories[0]?.id || "",
      kitchenStationId: stations[0]?.id || "",
      dietaryType: "VEG",
      prepTimeMinutes: 15,
      image: null
    });
  };

  const openEditModal = (item) => {
    setFormModal({
      id: item.id,
      name: item.name,
      description: item.description || "",
      price: item.price,
      categoryId: item.category?.id || "",
      subCategoryId: item.subCategory?.id || "",
      kitchenStationId: item.kitchenStationId || "",
      dietaryType: item.dietaryType || "VEG",
      prepTimeMinutes: item.prepTimeMinutes || 15,
      image: null
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formModal) return;
    const fd = new FormData();
    fd.append("name", formModal.name);
    fd.append("description", formModal.description);
    fd.append("price", formModal.price);
    fd.append("categoryId", formModal.categoryId);
    fd.append("subCategoryId", formModal.subCategoryId);
    if (formModal.kitchenStationId) fd.append("kitchenStationId", formModal.kitchenStationId);
    fd.append("dietaryType", formModal.dietaryType);
    fd.append("prepTimeMinutes", formModal.prepTimeMinutes);
    if (formModal.image) fd.append("image", formModal.image);

    setSaving(true);
    try {
      if (formModal.id) {
        await api.put(`/api/v1/menu/manage/items/${formModal.id}`, fd);
        toastr.success("Dish updated.");
      } else {
        await api.post("/api/v1/menu/manage/items", fd);
        toastr.success("Dish added to menu!");
      }
      setFormModal(null);
      loadData();
    } catch (err) {
      toastr.error(getErrorMessage(err, "Failed to save dish."));
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (item) => {
    try {
      await api.patch(`/api/v1/menu/manage/items/${item.id}/availability`, {
        available: !item.available
      });
      loadData();
    } catch {
      toastr.error("Failed to update availability.");
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/api/v1/menu/manage/items/${deleteTarget.id}`);
      toastr.info("Dish removed.");
      setDeleteTarget(null);
      loadData();
    } catch {
      toastr.error("Delete failed.");
    }
  };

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
      <PageHeader
        title="Menu & Stock Management"
        subtitle={`${catalog.items.length} dishes across ${catalog.categories.length} categories.`}
        actions={
          <button type="button" className="btn pp-btn-primary btn-sm" onClick={openCreateModal} disabled={loading}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Add Dish
          </button>
        }
      />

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
        <EmptyState
          icon="bi-journal-x"
          title="No dishes yet"
          description="Add your restaurant's dishes so guests can scan and order immediately."
          action={
            <button type="button" className="btn pp-btn-primary btn-sm" onClick={openCreateModal}>
              Add First Dish
            </button>
          }
        />
      ) : (
        <div className="row g-3">
          {filtered.map((item) => (
            <div key={item.id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
              <article className={`pp-card h-100 d-flex flex-column overflow-hidden ${!item.available ? "opacity-75" : ""}`}>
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
                    <span className="pp-badge pp-badge-neutral">{item.subCategory?.name}</span>
                  </div>
                  <div className="form-check form-switch small mb-3">
                    <input
                      id={`avail-${item.id}`}
                      type="checkbox"
                      className="form-check-input"
                      checked={item.available}
                      onChange={() => toggleAvailability(item)}
                    />
                    <label htmlFor={`avail-${item.id}`} className="form-check-label">
                      {item.available ? "In Stock" : "Out of Stock"}
                    </label>
                  </div>
                  <div className="d-flex gap-2 mt-auto pt-2 border-top">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary flex-fill"
                      onClick={() => openEditModal(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger flex-fill"
                      onClick={() => setDeleteTarget(item)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={Boolean(formModal)}
        onClose={() => !saving && setFormModal(null)}
        title={formModal?.id ? "Edit Dish" : "Add New Dish"}
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setFormModal(null)}>
              Cancel
            </button>
            <button type="submit" form="dish-form" className="btn pp-btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Dish"}
            </button>
          </>
        }
      >
        {formModal && (
          <form id="dish-form" onSubmit={handleSave} className="row g-3">
            <div className="col-md-7">
              <label className="form-label">Dish Name *</label>
              <input
                className="form-control"
                value={formModal.name}
                onChange={(e) => setFormModal({ ...formModal, name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-5">
              <label className="form-label">Price *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                className="form-control"
                value={formModal.price}
                onChange={(e) => setFormModal({ ...formModal, price: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Category *</label>
              <select
                className="form-select"
                value={formModal.categoryId}
                onChange={(e) => setFormModal({ ...formModal, categoryId: e.target.value })}
                required
              >
                {catalog.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Course / Subcategory *</label>
              <select
                className="form-select"
                value={formModal.subCategoryId}
                onChange={(e) => setFormModal({ ...formModal, subCategoryId: e.target.value })}
                required
              >
                {catalog.subCategories.map((sc) => (
                  <option key={sc.id} value={sc.id}>{sc.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Dietary</label>
              <select
                className="form-select"
                value={formModal.dietaryType}
                onChange={(e) => setFormModal({ ...formModal, dietaryType: e.target.value })}
              >
                <option value="VEG">Veg</option>
                <option value="NON_VEG">Non-Veg</option>
                <option value="VEGAN">Vegan</option>
                <option value="EGG">Egg</option>
              </select>
            </div>
            <div className="col-md-5">
              <label className="form-label">Kitchen Station</label>
              <select
                className="form-select"
                value={formModal.kitchenStationId}
                onChange={(e) => setFormModal({ ...formModal, kitchenStationId: e.target.value })}
              >
                <option value="">Any / Default</option>
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Prep (min)</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={formModal.prepTimeMinutes}
                onChange={(e) => setFormModal({ ...formModal, prepTimeMinutes: e.target.value })}
              />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                rows={2}
                value={formModal.description}
                onChange={(e) => setFormModal({ ...formModal, description: e.target.value })}
              />
            </div>
            <div className="col-12">
              <label className="form-label">Dish Photo (optional)</label>
              <input
                type="file"
                accept="image/*"
                className="form-control"
                onChange={(e) => setFormModal({ ...formModal, image: e.target.files?.[0] || null })}
              />
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Menu Dish"
        message={deleteTarget ? `Remove "${deleteTarget.name}" from your menu?` : ""}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default CounterMenuPage;
