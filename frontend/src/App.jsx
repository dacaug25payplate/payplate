import React, { useCallback, useEffect, useState } from "react";
import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgetPassword from "./pages/ForgetPassword";
import ProtectedRoute from "./pages/ProtectedRoute";

import AdminDashboard from "./pages/admin/AdminDashboard";
import UserDashboard from "./pages/user/UserDashboard";
import WaiterDashboard from "./pages/waiter/WaiterDashboard";
import CookDashboard from "./pages/cook/CookDashboard";
import Navbar from "./pages/Navbar";
import Viewmenu from "./pages/admin/viewMenu";
import AddDiscount from "./pages/admin/addDiscount";
import AdminViewFeedbacks from "./pages/admin/AdminViewFeedbacks";
import StaffList from "./pages/admin/staffList";
import StaffRegister from "./pages/admin/staffRegister";
import AddMenu from "./pages/admin/AddMenu";
import UserViewmenu from "./pages/user/UserViewMenu";
import ViewOrder from "./pages/cook/ViewOrder";
import UserViewOrder from "./pages/user/UserViewOrder";
import AdminViewOrders from "./pages/admin/AdminViewOrders";
import WaiterViewMenu from "./pages/waiter/WaiterViewMenu";
import OrderList from "./pages/waiter/OrderList";
import UserProfile from "./pages/UserProfile";
import ViewBill from "./pages/user/ViewBill";
import AddFeedback from "./pages/user/AddFeedback";

/* TOAST NOTIFICATIONS */
import CenterToast from "./pages/CenterToast";
import { registerToast } from "./Services/toastrService";

const AuthLayoutWithNavbar = () => (
  <div className="pp-shell">
    <Navbar />
    <main className="flex-grow-1 d-flex flex-column py-4 px-3">
      <Outlet />
    </main>
    <footer className="pp-footer">
      © 2026 PayPlate • Restaurant Order &amp; Billing System
    </footer>
  </div>
);

const router = createBrowserRouter([
  {
    path: "/",
    element: <AuthLayoutWithNavbar />,
    children: [
      { index: true, element: <Login /> },
      { path: "/login", element: <Login /> },
      { path: "/register", element: <Register /> },
      { path: "/forgetpassword", element: <ForgetPassword /> },
    ],
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute allowedRoles={["Admin"]}>
        <AdminDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Viewmenu /> },
      { path: "/admin/createStaff", element: <StaffList /> },
      { path: "/admin/addStaff", element: <StaffRegister /> },
      { path: "/admin/addmenu", element: <AddMenu /> },
      { path: "/admin/viewmenu", element: <Viewmenu /> },
      { path: "/admin/adddiscount", element: <AddDiscount /> },
      { path: "/admin/viewfeedbacks", element: <AdminViewFeedbacks /> },
      { path: "/admin/vieworders", element: <AdminViewOrders /> },
      { path: "/admin/userprofile", element: <UserProfile /> },
    ]
  },
  {
    path: "/cook",
    element: (
      <ProtectedRoute allowedRoles={["Cook"]}>
        <CookDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <ViewOrder /> },
      { path: "/cook/vieworder", element: <ViewOrder /> },
      { path: "/cook/userprofile", element: <UserProfile /> }
    ]
  },
  {
    path: "/waiter",
    element: (
      <ProtectedRoute allowedRoles={["Waiter"]}>
        <WaiterDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <OrderList /> },
      { path: "/waiter/orderlist", element: <OrderList /> },
      { path: "/waiter/viewmenu", element: <WaiterViewMenu /> },
      { path: "/waiter/userprofile", element: <UserProfile /> }
    ]
  },
  {
    path: "/user",
    element: (
      <ProtectedRoute allowedRoles={["User"]}>
        <UserDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <UserViewmenu /> },
      { path: "/user/vieworder", element: <UserViewOrder /> },
      { path: "/user/viewmenu", element: <UserViewmenu /> },
      { path: "/user/viewbill/:orderId", element: <ViewBill /> },
      { path: "/user/addfeedback/:orderId", element: <AddFeedback /> },
      { path: "/user/userprofile", element: <UserProfile /> }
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
