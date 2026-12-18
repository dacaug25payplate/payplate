import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { logout } from "../store/userSlice";
import toastr from "../Services/toastrService";

function useLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return async () => {
    try {
      await api.post("/api/v1/auth/logout");
    } catch {
      // Proceed with local cleanup even if token already expired
    } finally {
      dispatch(logout());
      toastr.info("Signed out.");
      navigate("/login");
    }
  };
}

export default useLogout;
