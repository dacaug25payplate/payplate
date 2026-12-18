import DashboardLayout from "../../components/DashboardLayout";

const PLATFORM_NAV = [
  { to: "/platform/restaurants", label: "Restaurants", icon: "bi-buildings" }
];

function PlatformDashboard() {
  return (
    <DashboardLayout
      roleLabel="System Admin"
      homePath="/platform/restaurants"
      profilePath="/platform/userprofile"
      navItems={PLATFORM_NAV}
    />
  );
}

export default PlatformDashboard;
