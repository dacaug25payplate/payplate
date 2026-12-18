import { useCallback, useEffect, useState } from "react";
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router-dom";
import Login from "./pages/Login";
import Navbar from "./pages/Navbar";
import ProtectedRoute from "./pages/ProtectedRoute";
import UserProfile from "./pages/UserProfile";
import GuestDiningPage from "./pages/guest/GuestDiningPage";
import PlatformDashboard from "./pages/platform/PlatformDashboard";
import PlatformRestaurants from "./pages/platform/PlatformRestaurants";
import CounterDashboard from "./pages/counter/CounterDashboard";
import CounterOrdersPage from "./pages/counter/CounterOrdersPage";
import CounterTablesPage from "./pages/counter/CounterTablesPage";
import CounterMenuPage from "./pages/counter/CounterMenuPage";
import CounterStaffPage from "./pages/counter/CounterStaffPage";
import CounterDiscountsPage from "./pages/counter/CounterDiscountsPage";
import CounterFeedbacksPage from "./pages/counter/CounterFeedbacksPage";
import WaiterDashboard from "./pages/waiter/WaiterDashboard";
import WaiterFloorPage from "./pages/waiter/WaiterFloorPage";
import WaiterMenuPage from "./pages/waiter/WaiterMenuPage";
import KitchenDashboard from "./pages/kitchen/KitchenDashboard";
import KitchenKdsPage from "./pages/kitchen/KitchenKdsPage";
import CenterToast from "./pages/CenterToast";
import { registerToast } from "./Services/toastrService";

const PublicShell = () => (
  <div className="pp-shell">
    <Navbar />
    <main className="flex-grow-1 d-flex flex-column py-4 px-3">
      <Outlet />
    </main>
    <footer className="pp-footer">© 2026 PayPlate • Multi-Restaurant QR Dine-In &amp; POS</footer>
  </div>
);

const router = createBrowserRouter([
  {
    path: "/",
    element: <PublicShell />,
    children: [
      { index: true, element: <Login /> },
      { path: "/login", element: <Login /> }
    ]
  },
  {
    path: "/d/:qrToken",
    element: <GuestDiningPage />
  },
  {
    path: "/platform",
    element: (
      <ProtectedRoute allowedRoles={["SYSTEM_ADMIN"]}>
        <PlatformDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/platform/restaurants" replace /> },
      { path: "restaurants", element: <PlatformRestaurants /> },
      { path: "userprofile", element: <UserProfile /> }
    ]
  },
  {
    path: "/counter",
    element: (
      <ProtectedRoute allowedRoles={["COUNTER_MANAGER"]}>
        <CounterDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/counter/orders" replace /> },
      { path: "orders", element: <CounterOrdersPage /> },
      { path: "tables", element: <CounterTablesPage /> },
      { path: "menu", element: <CounterMenuPage /> },
      { path: "staff", element: <CounterStaffPage /> },
      { path: "discounts", element: <CounterDiscountsPage /> },
      { path: "feedbacks", element: <CounterFeedbacksPage /> },
      { path: "userprofile", element: <UserProfile /> }
    ]
  },
  {
    path: "/waiter",
    element: (
      <ProtectedRoute allowedRoles={["WAITER"]}>
        <WaiterDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/waiter/floor" replace /> },
      { path: "floor", element: <WaiterFloorPage /> },
      { path: "menu", element: <WaiterMenuPage /> },
      { path: "userprofile", element: <UserProfile /> }
    ]
  },
  {
    path: "/kitchen",
    element: (
      <ProtectedRoute allowedRoles={["KOT_KITCHEN"]}>
        <KitchenDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/kitchen/kots" replace /> },
      { path: "kots", element: <KitchenKdsPage /> },
      { path: "userprofile", element: <UserProfile /> }
    ]
  }
]);

function App() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    registerToast((type, message) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <>
      <RouterProvider router={router} />
      <CenterToast toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
