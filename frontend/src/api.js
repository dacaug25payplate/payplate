import axios from "axios";
import store from "./store/store";
import { logout } from "./store/userSlice";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL !== undefined
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:8080";

const api = axios.create({
  baseURL: API_BASE_URL
});

api.interceptors.request.use((config) => {
  const isGuestPath = window.location.pathname.startsWith("/d/");
  const token = isGuestPath
    ? sessionStorage.getItem("pp_guest_token")
    : store.getState().user?.token || localStorage.getItem("token");

  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isGuestPath = window.location.pathname.startsWith("/d/");
    const isAuthAttempt = url.includes("/api/v1/auth/login");

    if (status === 401 && !isAuthAttempt && !isGuestPath) {
      store.dispatch(logout());
      if (window.location.pathname !== "/login" && window.location.pathname !== "/") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
