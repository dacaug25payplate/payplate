import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";

function AddMenu() {
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const initialForm = {
    menuname: "",
    price: "",
    description: "",
    categoryid: "",
    subcategoryid: "",
    image: null
  };

  const [form, setForm] = useState(initialForm);
  const [previewUrl, setPreviewUrl] = useState("");
  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get("/Menu/getAllCategory").then((res) => setCategories(res.data));
    api.get("/Menu/getAllSubCategory").then((res) => setSubcategories(res.data));
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateField = (name, value) => {
    let error = "";

    switch (name) {
      case "menuname":
        if (!value.trim()) error = "Dish name is required.";
        break;
      case "price":
        if (!value) error = "Price is required.";
        else if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) <= 0)
          error = "Enter a valid positive amount.";
        break;
      case "description":
        if (!value.trim()) error = "Description is required.";
        break;
      case "categoryid":
        if (!value) error = "Please select a category.";
        break;
      case "subcategoryid":
        if (!value) error = "Please select a subcategory.";
        break;
      case "image":
        if (!value) error = "Please upload a dish image.";
        break;
      default:
        break;
    }

    setErrors((prev) => ({ ...prev, [name]: error }));
    return !error;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "price" && value && !/^\d*\.?\d{0,2}$/.test(value)) return;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleBlur = (e) => {
    validateField(e.target.name, e.target.value);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setForm((prev) => ({ ...prev, image: file }));
    validateField("image", file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(file ? URL.createObjectURL(file) : "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    let valid = true;
    Object.keys(form).forEach((key) => {
      if (!validateField(key, form[key])) valid = false;
    });

    if (!valid) return;

    const formData = new FormData();
    Object.keys(form).forEach((key) => formData.append(key, form[key]));

    setSubmitting(true);
    try {
      await api.post("/Menu/menu", formData);
      toastr.success(`"${form.menuname}" added to the menu!`);
      setForm(initialForm);
      setErrors({});
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      toastr.error("Failed to add menu item. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Add New Dish"
        subtitle="Publish a new menu item with pricing, category, and photo."
        actions={
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate("/admin/viewmenu")}
          >
            <i className="bi bi-grid me-1" aria-hidden="true" />
            View Menu Catalog
          </button>
        }
      />

      <div className="row justify-content-center">
        <div className="col-12 col-lg-9">
          <form onSubmit={handleSubmit} className="pp-card p-4 shadow-sm" noValidate>
            <div className="row g-3">
              <div className="col-md-7">
                <label htmlFor="add-menuname" className="form-label">
                  Dish Name <span className="text-danger">*</span>
                </label>
                <input
                  id="add-menuname"
                  className={`form-control ${errors.menuname ? "is-invalid" : ""}`}
                  name="menuname"
                  placeholder="e.g., Paneer Tikka Masala"
                  value={form.menuname}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                />
                {errors.menuname && <div className="invalid-feedback">{errors.menuname}</div>}
              </div>

              <div className="col-md-5">
                <label htmlFor="add-price" className="form-label">
                  Price <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text">₹</span>
                  <input
                    id="add-price"
                    className={`form-control ${errors.price ? "is-invalid" : ""}`}
                    name="price"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={form.price}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                  />
                  {errors.price && <div className="invalid-feedback">{errors.price}</div>}
                </div>
              </div>

              <div className="col-md-6">
                <label htmlFor="add-category" className="form-label">
                  Category <span className="text-danger">*</span>
                </label>
                <select
                  id="add-category"
                  className={`form-select ${errors.categoryid ? "is-invalid" : ""}`}
                  name="categoryid"
                  value={form.categoryid}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat.categoryid} value={cat.categoryid}>
                      {cat.categoryname}
                    </option>
                  ))}
                </select>
                {errors.categoryid && <div className="invalid-feedback">{errors.categoryid}</div>}
              </div>

              <div className="col-md-6">
                <label htmlFor="add-subcategory" className="form-label">
                  Subcategory <span className="text-danger">*</span>
                </label>
                <select
                  id="add-subcategory"
                  className={`form-select ${errors.subcategoryid ? "is-invalid" : ""}`}
                  name="subcategoryid"
                  value={form.subcategoryid}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                >
                  <option value="">Select Subcategory</option>
                  {subcategories.map((sub) => (
                    <option key={sub.subcategoryid} value={sub.subcategoryid}>
                      {sub.subcategoryname}
                    </option>
                  ))}
                </select>
                {errors.subcategoryid && <div className="invalid-feedback">{errors.subcategoryid}</div>}
              </div>

              <div className="col-12">
                <label htmlFor="add-description" className="form-label">
                  Description <span className="text-danger">*</span>
                </label>
                <textarea
                  id="add-description"
                  className={`form-control ${errors.description ? "is-invalid" : ""}`}
                  name="description"
                  placeholder="Describe ingredients, portion size, or preparation style..."
                  value={form.description}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  rows={3}
                  required
                />
                {errors.description && <div className="invalid-feedback">{errors.description}</div>}
              </div>

              <div className="col-12">
                <label htmlFor="add-image" className="form-label">
                  Dish Image <span className="text-danger">*</span>
                </label>
                <input
                  id="add-image"
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className={`form-control ${errors.image ? "is-invalid" : ""}`}
                  onChange={handleFileChange}
                  required
                />
                {errors.image && <div className="invalid-feedback">{errors.image}</div>}

                {previewUrl && (
                  <div className="mt-3 d-inline-block border rounded-3 overflow-hidden bg-light">
                    <img
                      src={previewUrl}
                      alt="Selected dish preview"
                      style={{ width: "200px", height: "130px", objectFit: "cover", display: "block" }}
                    />
                  </div>
                )}
              </div>

              <div className="col-12 d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate("/admin/viewmenu")}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn pp-btn-primary px-4" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    "Save Dish"
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AddMenu;
