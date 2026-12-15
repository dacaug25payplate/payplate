import DashboardLayout from "../../components/DashboardLayout";

const COOK_NAV = [
  { to: "/cook/vieworder", label: "Kitchen Queue", icon: "bi-fire" }
];

function CookDashboard() {
  return (
    <DashboardLayout
      roleLabel="Kitchen"
      homePath="/cook/vieworder"
      profilePath="/cook/userprofile"
      navItems={COOK_NAV}
      navLayout="sidebar"
    />
  );
}

export default CookDashboard;
