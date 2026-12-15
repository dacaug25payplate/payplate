import DashboardLayout from "../../components/DashboardLayout";

const ADMIN_NAV = [
  { to: "/admin/viewmenu", label: "Menu Catalog", icon: "bi-grid" },
  { to: "/admin/addmenu", label: "Add Dish", icon: "bi-plus-square" },
  { to: "/admin/vieworders", label: "Orders & Billing", icon: "bi-receipt" },
  { to: "/admin/createStaff", label: "Staff Members", icon: "bi-people" },
  { to: "/admin/adddiscount", label: "Discounts", icon: "bi-percent" },
  { to: "/admin/viewfeedbacks", label: "Feedbacks", icon: "bi-chat-square-quote" }
];

function AdminDashboard() {
  return (
    <DashboardLayout
      roleLabel="Admin"
      homePath="/admin/viewmenu"
      profilePath="/admin/userprofile"
      navItems={ADMIN_NAV}
      navLayout="sidebar"
    />
  );
}

export default AdminDashboard;
