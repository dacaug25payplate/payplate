import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import toastr from "../Services/toastrService";

function Register() {
  const navigate = useNavigate();

  const initialForm = {
    username: "",
    password: "",
    confirmPassword: "",
    mobileno: "",
    address: "",
    answer: "",
    role: { roleid: 2 },
    question: { questionid: "" }
  };

  const [form, setForm] = useState(initialForm);
  const [questions, setQuestions] = useState([]);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordRules, setShowPasswordRules] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState("");
  const [checkingUsername, setCheckingUsername] = useState(false);

  const checkUsernameAvailability = async (username) => {
    if (!username.trim()) return;

    try {
      setCheckingUsername(true);
      const res = await api.get("/api/user/check-username", {
        params: { username }
      });

      if (res.data === true) {
        setUsernameStatus("Username already exists");
      } else {
        setUsernameStatus("Username available");
      }
    } catch {
      setUsernameStatus("");
    } finally {
      setCheckingUsername(false);
    }
  };

  useEffect(() => {
    api
      .get("/api/user/questions")
      .then((res) => setQuestions(res.data))
      .catch(() => toastr.error("Unable to load security questions"));
  }, []);

  const passwordRules = {
    length: form.password.length >= 6 && form.password.length <= 12,
    uppercase: /[A-Z]/.test(form.password),
    number: /\d/.test(form.password),
    special: /[@$!%*?&]/.test(form.password)
  };
  const isPasswordFullyValid = Object.values(passwordRules).every(Boolean);

  useEffect(() => {
    if (isPasswordFullyValid) {
      setShowPasswordRules(false);
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
  }, [isPasswordFullyValid]);

  const validate = () => {
    let newErrors = {};

    if (!form.username.trim()) {
      newErrors.username = "Username is required.";
    } else if (usernameStatus === "Username already exists") {
      newErrors.username = "Please choose a different username.";
    }

    if (!form.password) {
      newErrors.password = ["Password is required."];
      setShowPasswordRules(true);
    } else {
      const messages = [];
      if (!passwordRules.length) messages.push("Must be 6–12 characters long");
      if (!passwordRules.uppercase) messages.push("Must include one uppercase letter");
      if (!passwordRules.number) messages.push("Must include one number");
      if (!passwordRules.special) messages.push("Must include one special character (@$!%*?&)");

      if (messages.length > 0) {
        newErrors.password = messages;
        setShowPasswordRules(true);
      }
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Confirm password is required.";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    if (!form.mobileno) {
      newErrors.mobileno = "Mobile number is required.";
    } else if (!/^\d{10}$/.test(form.mobileno)) {
      newErrors.mobileno = "Mobile number must be exactly 10 digits.";
    }

    if (!form.address.trim()) {
      newErrors.address = "Address is required.";
    }

    if (!form.question.questionid) {
      newErrors.question = "Please select a security question.";
    }

    if (!form.answer.trim()) {
      newErrors.answer = "Answer is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = { ...form };
    delete payload.confirmPassword;

    setSubmitting(true);
    try {
      await api.post("/api/user/register", payload);
      toastr.success("Account created! You can now sign in.");
      setForm(initialForm);
      navigate("/login");
    } catch (err) {
      const msg = err.response?.data;
      if (msg === "USERNAME_EXISTS") {
        setErrors((prev) => ({ ...prev, username: "Username already exists." }));
        toastr.error("Username already exists.");
      } else if (msg === "MOBILE_EXISTS") {
        setErrors((prev) => ({ ...prev, mobileno: "Mobile number is already registered." }));
        toastr.error("Mobile number already registered.");
      } else {
        toastr.error("Registration failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container my-auto py-3">
      <div className="row justify-content-center">
        <div className="col-12 col-lg-8 col-xl-7">
          <div className="pp-card p-4 p-md-5 shadow-sm">
            <div className="mb-4">
              <h1 className="h4 fw-bold mb-1">Create Customer Account</h1>
              <p className="text-muted small mb-0">
                Join PayPlate to browse our menu, order from your table, and pay seamlessly.
              </p>
            </div>

            <form onSubmit={submit} className="row g-3" noValidate>
              {/* Username */}
              <div className="col-md-6">
                <label htmlFor="reg-username" className="form-label">
                  Username <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-username"
                  type="text"
                  autoComplete="username"
                  placeholder="Choose a unique username"
                  className={`form-control ${errors.username || usernameStatus === "Username already exists" ? "is-invalid" : usernameStatus === "Username available" ? "is-valid" : ""}`}
                  value={form.username}
                  onChange={(e) => {
                    setForm({ ...form, username: e.target.value });
                    setUsernameStatus("");
                    setErrors((prev) => ({ ...prev, username: undefined }));
                  }}
                  onBlur={() => checkUsernameAvailability(form.username)}
                  required
                />
                {checkingUsername && (
                  <small className="text-muted d-block mt-1">Checking availability...</small>
                )}
                {!checkingUsername && usernameStatus && !errors.username && (
                  <small className={`d-block mt-1 ${usernameStatus.includes("available") ? "text-success" : "text-danger"}`}>
                    {usernameStatus}
                  </small>
                )}
                {errors.username && <div className="invalid-feedback d-block">{errors.username}</div>}
              </div>

              {/* Mobile */}
              <div className="col-md-6">
                <label htmlFor="reg-mobile" className="form-label">
                  Mobile Number <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  className={`form-control ${errors.mobileno ? "is-invalid" : ""}`}
                  maxLength={10}
                  value={form.mobileno}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) {
                      setForm({ ...form, mobileno: e.target.value });
                      setErrors((prev) => ({ ...prev, mobileno: undefined }));
                    }
                  }}
                  required
                />
                {errors.mobileno && <div className="invalid-feedback d-block">{errors.mobileno}</div>}
              </div>

              {/* Password */}
              <div className="col-md-6">
                <label htmlFor="reg-password" className="form-label">
                  Password <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="6–12 characters"
                    className={`form-control ${errors.password ? "is-invalid" : ""}`}
                    value={form.password}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value.length <= 12) {
                        setForm({ ...form, password: value });
                      }
                    }}
                    onFocus={() => setShowPasswordRules(true)}
                    aria-describedby="reg-password-rules"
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

                {errors.password && (
                  <div className="text-danger small mt-1">
                    {errors.password.map((msg, i) => (
                      <div key={i}>• {msg}</div>
                    ))}
                  </div>
                )}

                {showPasswordRules && !isPasswordFullyValid && (
                  <div id="reg-password-rules" className="small mt-2 p-2 rounded bg-light border">
                    <div className={passwordRules.length ? "text-success fw-medium" : "text-muted"}>
                      <i className={`bi ${passwordRules.length ? "bi-check-circle-fill" : "bi-circle"} me-1`} aria-hidden="true" />
                      6–12 characters
                    </div>
                    <div className={passwordRules.uppercase ? "text-success fw-medium" : "text-muted"}>
                      <i className={`bi ${passwordRules.uppercase ? "bi-check-circle-fill" : "bi-circle"} me-1`} aria-hidden="true" />
                      One uppercase letter (A–Z)
                    </div>
                    <div className={passwordRules.number ? "text-success fw-medium" : "text-muted"}>
                      <i className={`bi ${passwordRules.number ? "bi-check-circle-fill" : "bi-circle"} me-1`} aria-hidden="true" />
                      One number (0–9)
                    </div>
                    <div className={passwordRules.special ? "text-success fw-medium" : "text-muted"}>
                      <i className={`bi ${passwordRules.special ? "bi-check-circle-fill" : "bi-circle"} me-1`} aria-hidden="true" />
                      One special character (@$!%*?&)
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="col-md-6">
                <label htmlFor="reg-confirm-password" className="form-label">
                  Confirm Password <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  className={`form-control ${errors.confirmPassword ? "is-invalid" : ""}`}
                  value={form.confirmPassword}
                  onChange={(e) => {
                    setForm({ ...form, confirmPassword: e.target.value });
                    setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }}
                  required
                />
                {errors.confirmPassword && (
                  <div className="invalid-feedback d-block">{errors.confirmPassword}</div>
                )}
              </div>

              {/* Address */}
              <div className="col-12">
                <label htmlFor="reg-address" className="form-label">
                  Address <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="Street address, city"
                  className={`form-control ${errors.address ? "is-invalid" : ""}`}
                  value={form.address}
                  onChange={(e) => {
                    setForm({ ...form, address: e.target.value });
                    setErrors((prev) => ({ ...prev, address: undefined }));
                  }}
                  required
                />
                {errors.address && <div className="invalid-feedback d-block">{errors.address}</div>}
              </div>

              {/* Security Question */}
              <div className="col-md-6">
                <label htmlFor="reg-question" className="form-label">
                  Security Question <span className="text-danger">*</span>
                </label>
                <select
                  id="reg-question"
                  className={`form-select ${errors.question ? "is-invalid" : ""}`}
                  value={form.question.questionid}
                  onChange={(e) => {
                    setForm({ ...form, question: { questionid: e.target.value } });
                    setErrors((prev) => ({ ...prev, question: undefined }));
                  }}
                  required
                >
                  <option value="">Select a question for recovery</option>
                  {questions.map((q) => (
                    <option key={q.questionid} value={q.questionid}>
                      {q.question}
                    </option>
                  ))}
                </select>
                {errors.question && <div className="invalid-feedback d-block">{errors.question}</div>}
              </div>

              {/* Answer */}
              <div className="col-md-6">
                <label htmlFor="reg-answer" className="form-label">
                  Security Answer <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-answer"
                  type="text"
                  placeholder="Your answer"
                  className={`form-control ${errors.answer ? "is-invalid" : ""}`}
                  value={form.answer}
                  onChange={(e) => {
                    setForm({ ...form, answer: e.target.value });
                    setErrors((prev) => ({ ...prev, answer: undefined }));
                  }}
                  required
                />
                {errors.answer && <div className="invalid-feedback d-block">{errors.answer}</div>}
              </div>

              {/* Submit */}
              <div className="col-12 mt-4">
                <button type="submit" className="btn pp-btn-primary w-100" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Creating Account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </button>
              </div>
            </form>

            <div className="text-center mt-4 pt-3 border-top small text-muted">
              Already have an account?{" "}
              <Link to="/login" className="fw-semibold text-decoration-none" style={{ color: "var(--pp-primary)" }}>
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
