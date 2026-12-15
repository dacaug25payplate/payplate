import DashboardLayout from "../../components/DashboardLayout";

const USER_NAV = [
  { to: "/user/viewmenu", label: "Browse Menu", icon: "bi-book" },
  { to: "/user/vieworder", label: "My Orders", icon: "bi-bag-check" }
];

function UserDashboard() {
  return (
    <DashboardLayout
      roleLabel="Customer"
      homePath="/user/viewmenu"
      profilePath="/user/userprofile"
      navItems={USER_NAV}
      navLayout="topnav"
    />
  );
}

export default UserDashboard;
