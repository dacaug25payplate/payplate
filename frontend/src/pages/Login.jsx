import { useState } from "react";
import { useDispatch } from "react-redux";
import { setCredentials } from "../store/userSlice";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";
import toastr from "../Services/toastrService";

function Login() {
  const [data, setData] = useState({ username: "", password: "" });
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setUsernameError("");
    setPasswordError("");
    setFormError("");

    if (!data.username.trim()) {
      setUsernameError("Username is required.");
      return;
    }
    if (!data.password) {
      setPasswordError("Password is required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/api/user/login", data);
      const { token, user } = res.data;

      dispatch(setCredentials({ token, user }));
      toastr.success(`Welcome back, ${user?.username || "User"}!`);

      const roleId = user?.role?.roleid;
      if (roleId === 1) navigate("/admin");
      else if (roleId === 2) navigate("/user");
      else if (roleId === 3) navigate("/waiter");
      else if (roleId === 4) navigate("/cook");
    } catch (err) {
      if (err.response && err.response.data) {
        if (err.response.data === "User not found") {
          setUsernameError("No account found with this username.");
        } else if (err.response.data === "Wrong password") {
          setPasswordError("Incorrect password. Please try again.");
        } else {
          setFormError("Login failed. Please check your credentials and try again.");
        }
      } else {
        setFormError("Unable to connect to the server. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container my-auto py-3">
      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-7 col-lg-5 col-xl-4">
          <div className="pp-card p-4 p-sm-4 shadow-sm">
            <div className="text-center mb-4">
              <div
                className="pp-brand-mark mx-auto mb-3"
                style={{ width: "48px", height: "48px", fontSize: "1.35rem" }}
                aria-hidden="true"
              >
                <i className="bi bi-shop-window" />
              </div>
              <h1 className="h4 fw-bold mb-1">Welcome to PayPlate</h1>
              <p className="text-muted small mb-0">Sign in to order, manage kitchen queues, or review billing</p>
            </div>

            {formError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleLogin} noValidate>
              {/* Username */}
              <div className="mb-3">
                <label htmlFor="login-username" className="form-label">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username"
                  className={`form-control ${usernameError ? "is-invalid" : ""}`}
                  value={data.username}
                  onChange={(e) => {
                    setData({ ...data, username: e.target.value });
                    setUsernameError("");
                    setFormError("");
                  }}
                  aria-describedby={usernameError ? "login-username-err" : undefined}
                  required
                />
                {usernameError && (
                  <div id="login-username-err" className="invalid-feedback">
                    {usernameError}
                  </div>
                )}
              </div>

              {/* Password */}
              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <label htmlFor="login-password" className="form-label">
                    Password
                  </label>
                  <Link to="/forgetpassword" className="small text-decoration-none fw-medium" style={{ color: "var(--pp-primary)" }}>
                    Forgot password?
                  </Link>
                </div>
                <div className="input-group">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className={`form-control ${passwordError ? "is-invalid" : ""}`}
                    value={data.password}
                    onChange={(e) => {
                      setData({ ...data, password: e.target.value });
                      setPasswordError("");
                      setFormError("");
                    }}
                    aria-describedby={passwordError ? "login-password-err" : undefined}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" />
                  </button>
                  {passwordError && (
                    <div id="login-password-err" className="invalid-feedback">
                      {passwordError}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="btn pp-btn-primary w-100 mt-2"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>

            <div className="text-center mt-4 pt-3 border-top small text-muted">
              New to PayPlate?{" "}
              <Link to="/register" className="fw-semibold text-decoration-none" style={{ color: "var(--pp-primary)" }}>
                Create a customer account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
