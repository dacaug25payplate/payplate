import { useCallback } from "react";
import { useSelector } from "react-redux";
import DashboardLayout from "../../components/DashboardLayout";
import { useKotStream } from "../../hooks/useKotStream";

const WAITER_NAV = [
  { to: "/waiter/floor", label: "Floor & Tables", icon: "bi-grid-3x3-gap" },
  { to: "/waiter/menu", label: "Menu Reference", icon: "bi-book" }
];

function WaiterDashboard() {
  const token = useSelector((s) => s.user.token);
  const noop = useCallback(() => {}, []);
  const liveConnected = useKotStream(token, noop);

  return (
    <DashboardLayout
      roleLabel="Waiter"
      homePath="/waiter/floor"
      profilePath="/waiter/userprofile"
      navItems={WAITER_NAV}
      liveConnected={liveConnected}
    />
  );
}

export default WaiterDashboard;
