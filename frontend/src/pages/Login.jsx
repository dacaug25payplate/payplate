import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { setCredentials } from "../store/userSlice";
import { ROLE_HOME, getErrorMessage } from "../lib/format";
import toastr from "../Services/toastrService";

function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [qrInput, setQrInput] = useState("");
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.username.trim() || !form.password) {
      setFormError("Please enter both username and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/api/v1/auth/login", {
        username: form.username.trim(),
        password: form.password
      });
      const { token, user } = res.data;
      dispatch(setCredentials({ token, user }));
      toastr.success(`Welcome, ${user.fullName || user.username}!`);
      navigate(ROLE_HOME[user.role] || "/login", { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, "Invalid username or password."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQrJump = (e) => {
    e.preventDefault();
    const raw = qrInput.trim();
    if (!raw) return;
    const match = raw.match(/\/d\/([^/?#]+)/);
    const token = match ? match[1] : raw;
    navigate(`/d/${encodeURIComponent(token)}`);
  };

  return (
    <div className="container my-auto py-3">
      <div className="row justify-content-center g-4 align-items-center">
        <div className="col-12 col-sm-10 col-md-7 col-lg-5 col-xl-4">
          <div className="pp-card p-4 shadow-sm">
            <div className="text-center mb-4">
              <div
                className="pp-brand-mark mx-auto mb-3"
                style={{ width: "48px", height: "48px", fontSize: "1.35rem" }}
                aria-hidden="true"
              >
                <i className="bi bi-shop-window" />
              </div>
              <h1 className="h4 fw-bold mb-1">PayPlate Staff &amp; Admin</h1>
              <p className="text-muted small mb-0">
                Sign in for Platform Admin, Counter Manager, Waiter, or KOT Kitchen
              </p>
            </div>

            {formError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleLogin} noValidate>
              <div className="mb-3">
                <label htmlFor="login-username" className="form-label">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your staff or admin username"
                  className="form-control"
                  value={form.username}
                  onChange={(e) => {
                    setForm({ ...form, username: e.target.value });
                    setFormError("");
                  }}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="login-password" className="form-label">
                  Password
                </label>
                <div className="input-group">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="form-control"
                    value={form.password}
                    onChange={(e) => {
                      setForm({ ...form, password: e.target.value });
                      setFormError("");
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button type="submit" className="btn pp-btn-primary w-100 mt-2" disabled={submitting}>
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

            <div className="mt-4 pt-3 border-top">
              <div className="small fw-semibold text-secondary mb-2">
                <i className="bi bi-qr-code-scan me-1" aria-hidden="true" />
                Dining at a table? No login required
              </div>
              <form onSubmit={handleQrJump} className="input-group input-group-sm">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Paste table QR code or /d/... link"
                  aria-label="Table QR code"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                />
                <button type="submit" className="btn btn-outline-secondary">
                  Open Table
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
