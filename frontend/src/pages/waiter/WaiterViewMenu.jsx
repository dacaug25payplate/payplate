import { useEffect, useState } from "react";
import api, { API_BASE_URL } from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import MenuFilterBar from "../../components/MenuFilterBar";
import SafeImage from "../../components/SafeImage";
import { CategoryBadge } from "../../components/StatusBadge";
import { CardGridSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

function WaiterViewMenu() {
  const [menuList, setMenuList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState("");
  const [categoryid, setCategoryId] = useState(null);
  const [subcategoryid, setSubCategoryId] = useState("");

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
        if (active) toastr.error("Unable to load menu catalog.");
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

  return (
    <div>
      <PageHeader
        title="Restaurant Menu"
        subtitle="Quickly check dish descriptions, categories, and pricing for guests."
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
          icon="bi-search"
          title="No dishes match your filters"
          description="Try clearing your search or choosing a different category."
          action={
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

                  <p className="small text-muted pp-line-clamp-2 mb-0">
                    {menu.description || "Freshly prepared to order."}
                  </p>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default WaiterViewMenu;
