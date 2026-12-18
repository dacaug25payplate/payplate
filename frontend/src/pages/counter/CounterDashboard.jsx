import { useCallback } from "react";
import { useSelector } from "react-redux";
import DashboardLayout from "../../components/DashboardLayout";
import { useKotStream } from "../../hooks/useKotStream";

const COUNTER_NAV = [
  { to: "/counter/orders", label: "Counter & Orders", icon: "bi-receipt" },
  { to: "/counter/tables", label: "Hotel & Tables QR", icon: "bi-qr-code" },
  { to: "/counter/menu", label: "Menu & Stock", icon: "bi-grid" },
  { to: "/counter/staff", label: "Staff & Kitchens", icon: "bi-people" },
  { to: "/counter/discounts", label: "Discounts", icon: "bi-percent" },
  { to: "/counter/feedbacks", label: "Feedbacks", icon: "bi-chat-square-quote" }
];

function CounterDashboard() {
  const token = useSelector((s) => s.user.token);
  const noop = useCallback(() => {}, []);
  const liveConnected = useKotStream(token, noop);

  return (
    <DashboardLayout
      roleLabel="Counter Manager"
      homePath="/counter/orders"
      profilePath="/counter/userprofile"
      navItems={COUNTER_NAV}
      liveConnected={liveConnected}
    />
  );
}

export default CounterDashboard;
