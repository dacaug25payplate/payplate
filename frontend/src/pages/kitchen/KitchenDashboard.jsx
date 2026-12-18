import { useCallback } from "react";
import { useSelector } from "react-redux";
import DashboardLayout from "../../components/DashboardLayout";
import { useKotStream } from "../../hooks/useKotStream";

const KITCHEN_NAV = [{ to: "/kitchen/kots", label: "KOT Display", icon: "bi-fire" }];

function KitchenDashboard() {
  const token = useSelector((s) => s.user.token);
  const noop = useCallback(() => {}, []);
  const liveConnected = useKotStream(token, noop);

  return (
    <DashboardLayout
      roleLabel="KOT Kitchen"
      homePath="/kitchen/kots"
      profilePath="/kitchen/userprofile"
      navItems={KITCHEN_NAV}
      liveConnected={liveConnected}
    />
  );
}

export default KitchenDashboard;
