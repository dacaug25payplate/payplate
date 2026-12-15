import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import MenuFilterBar from "../../components/MenuFilterBar";
import SafeImage from "../../components/SafeImage";
import { CategoryBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import ModalDialog from "../../components/ModalDialog";
import ConfirmDialog from "../../components/ConfirmDialog";

function Viewmenu() {
  const navigate = useNavigate();

  const [menuList, setMenuList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState("");
  const [categoryid, setCategoryId] = useState(null);
  const [subcategoryid, setSubCategoryId] = useState("");

  const [editingMenu, setEditingMenu] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/Menu/getAllCategory"),
      api.get("/Menu/getAllSubCategory"),
      api.get("/Menu/getAllMenu")
    ])
      .then(([catRes, subRes, menuRes]) => {
        if (!active) return;
        setCategories(catRes.data);
        setSubCategories(subRes.data);
        setMenuList(menuRes.data);
      })
      .catch(() => {
        if (active) toastr.error("Failed to load menu catalog.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredMenu = menuList.filter((menu) => {
    const q = searchText.trim().toLowerCase();
    return (
      (!q ||
        menu.menuname?.toLowerCase().includes(q) ||
        menu.description?.toLowerCase().includes(q) ||
        menu.category?.categoryname?.toLowerCase().includes(q) ||
        menu.subCategory?.subcategoryname?.toLowerCase().includes(q)) &&
      (categoryid === null || menu.category?.categoryid === categoryid) &&
      (subcategoryid === "" || menu.subCategory?.subcategoryid === Number(subcategoryid))
    );
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/Menu/deletemenu/${deleteTarget.menuid}`);
      setMenuList((prev) => prev.filter((menu) => menu.menuid !== deleteTarget.menuid));
      toastr.success(`"${deleteTarget.menuname}" deleted from menu.`);
      setDeleteTarget(null);
    } catch (error) {
      console.error(error);
      toastr.error("Failed to delete menu item.");
    } finally {
      setDeleting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingMenu) return;

    if (!editingMenu.menuname?.trim()) {
      toastr.warning("Dish name cannot be empty.");
      return;
    }
    if (!editingMenu.price || Number(editingMenu.price) <= 0) {
      toastr.warning("Please enter a valid price.");
      return;
    }

    const formData = new FormData();
    formData.append("menuname", editingMenu.menuname);
    formData.append("description", editingMenu.description || "");
    formData.append("price", editingMenu.price);
    formData.append("categoryid", editingMenu.category?.categoryid || "");
    formData.append("subcategoryid", editingMenu.subCategory?.subcategoryid || "");

    if (editingMenu.newImage) {
      formData.append("image", editingMenu.newImage);
    }

    setSaving(true);
    try {
      await api.put(`/Menu/updatemenu/${editingMenu.menuid}`, formData);
      toastr.success(`"${editingMenu.menuname}" updated.`);
      const res = await api.get("/Menu/getAllMenu");
      setMenuList(res.data);
      setEditingMenu(null);
    } catch {
      toastr.error("Failed to update menu item.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Menu Catalog"
        subtitle={`${menuList.length} dishes configured across ${categories.length} categories.`}
        actions={
          <button
            type="button"
            className="btn pp-btn-primary btn-sm"
            onClick={() => navigate("/admin/addmenu")}
          >
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Add Dish
          </button>
        }
      />

      <MenuFilterBar
        searchText={searchText}
        onSearchChange={setSearchText}
        categories={categories}
        categoryid={categoryid}
        onCategoryChange={setCategoryId}
        subCategories={subCategories}
        subcategoryid={subcategoryid}
        onSubCategoryChange={setSubCategoryId}
        onReset={() => {
          setSearchText("");
          setCategoryId(null);
          setSubCategoryId("");
        }}
      />

      {loading ? (
        <CardGridSkeleton count={8} />
      ) : filteredMenu.length === 0 ? (
        <EmptyState
          icon="bi-journal-x"
          title="No menu items found"
          description={
            menuList.length === 0
              ? "Get started by adding your first dish to the menu."
              : "Try adjusting your search or filter selections."
          }
          action={
            menuList.length === 0 ? (
              <button
                type="button"
                className="btn pp-btn-primary btn-sm"
                onClick={() => navigate("/admin/addmenu")}
              >
                Add First Dish
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => {
                  setSearchText("");
                  setCategoryId(null);
                  setSubCategoryId("");
                }}
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="row g-3 g-md-4">
          {filteredMenu.map((menu) => (
            <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={menu.menuid}>
              <article className="pp-card h-100 d-flex flex-column overflow-hidden">
                <div className="pp-menu-img-wrap">
                  <SafeImage
                    src={menu.imageUrl ? `${API_BASE_URL}${menu.imageUrl}` : ""}
                    alt={menu.menuname}
                    className="pp-menu-img"
                  />
                </div>

                <div className="p-3 d-flex flex-column flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <h2 className="h6 fw-bold mb-0">{menu.menuname}</h2>
                    <span className="fw-bold text-success pp-tabular text-nowrap">
                      ₹{Number(menu.price || 0).toFixed(2)}
                    </span>
                  </div>

                  <div className="d-flex flex-wrap gap-1 mb-2">
                    <CategoryBadge category={menu.category} />
                    {menu.subCategory?.subcategoryname && (
                      <span className="pp-badge pp-badge-neutral">
                        {menu.subCategory.subcategoryname}
                      </span>
                    )}
                  </div>

                  <p className="small text-muted pp-line-clamp-2 mb-3 flex-grow-1">
                    {menu.description || "No description provided."}
                  </p>

                  <div className="d-flex gap-2 mt-auto pt-2 border-top">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary flex-fill"
                      onClick={() => setEditingMenu({ ...menu })}
                    >
                      <i className="bi bi-pencil me-1" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger flex-fill"
                      onClick={() => setDeleteTarget(menu)}
                    >
                      <i className="bi bi-trash me-1" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}

      {/* EDIT MENU DIALOG */}
      <ModalDialog
        open={Boolean(editingMenu)}
        onClose={() => !saving && setEditingMenu(null)}
        title="Edit Menu Item"
        subtitle={editingMenu ? `Updating "${editingMenu.menuname}"` : ""}
        titleId="edit-menu-dialog-title"
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setEditingMenu(null)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-menu-form"
              className="btn pp-btn-primary"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        {editingMenu && (
          <form id="edit-menu-form" onSubmit={handleUpdate} className="row g-3">
            <div className="col-md-7">
              <label htmlFor="edit-menu-name" className="form-label">
                Dish Name <span className="text-danger">*</span>
              </label>
              <input
                id="edit-menu-name"
                className="form-control"
                value={editingMenu.menuname}
                onChange={(e) =>
                  setEditingMenu({ ...editingMenu, menuname: e.target.value })
                }
                required
              />
            </div>

            <div className="col-md-5">
              <label htmlFor="edit-menu-price" className="form-label">
                Price (₹) <span className="text-danger">*</span>
              </label>
              <div className="input-group">
                <span className="input-group-text">₹</span>
                <input
                  id="edit-menu-price"
                  type="number"
                  step="0.01"
                  min="1"
                  className="form-control"
                  value={editingMenu.price}
                  onChange={(e) =>
                    setEditingMenu({ ...editingMenu, price: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="col-md-6">
              <label htmlFor="edit-menu-category" className="form-label">
                Category
              </label>
              <select
                id="edit-menu-category"
                className="form-select"
                value={editingMenu.category?.categoryid || ""}
                onChange={(e) =>
                  setEditingMenu({
                    ...editingMenu,
                    category: { ...editingMenu.category, categoryid: Number(e.target.value) }
                  })
                }
              >
                {categories.map((cat) => (
                  <option key={cat.categoryid} value={cat.categoryid}>
                    {cat.categoryname}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label htmlFor="edit-menu-subcategory" className="form-label">
                Subcategory
              </label>
              <select
                id="edit-menu-subcategory"
                className="form-select"
                value={editingMenu.subCategory?.subcategoryid || ""}
                onChange={(e) =>
                  setEditingMenu({
                    ...editingMenu,
                    subCategory: { ...editingMenu.subCategory, subcategoryid: Number(e.target.value) }
                  })
                }
              >
                {subCategories.map((sc) => (
                  <option key={sc.subcategoryid} value={sc.subcategoryid}>
                    {sc.subcategoryname}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12">
              <label htmlFor="edit-menu-desc" className="form-label">
                Description
              </label>
              <textarea
                id="edit-menu-desc"
                className="form-control"
                rows={3}
                value={editingMenu.description || ""}
                onChange={(e) =>
                  setEditingMenu({ ...editingMenu, description: e.target.value })
                }
              />
            </div>

            <div className="col-12">
              <label htmlFor="edit-menu-image" className="form-label">
                Replace Dish Image <span className="text-muted fw-normal">(optional)</span>
              </label>
              <input
                id="edit-menu-image"
                type="file"
                accept="image/*"
                className="form-control"
                onChange={(e) =>
                  setEditingMenu({ ...editingMenu, newImage: e.target.files[0] })
                }
              />
            </div>
          </form>
        )}
      </ModalDialog>

      {/* DELETE CONFIRMATION */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Menu Item"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.menuname}" from the menu? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Dish"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default Viewmenu;
