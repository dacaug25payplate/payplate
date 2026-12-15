import DashboardLayout from "../../components/DashboardLayout";

const WAITER_NAV = [
  { to: "/waiter/orderlist", label: "Ready Orders", icon: "bi-bell" },
  { to: "/waiter/viewmenu", label: "Browse Menu", icon: "bi-book" }
];

function WaiterDashboard() {
  return (
    <DashboardLayout
      roleLabel="Waiter"
      homePath="/waiter/orderlist"
      profilePath="/waiter/userprofile"
      navItems={WAITER_NAV}
      navLayout="sidebar"
    />
  );
}

export default WaiterDashboard;
