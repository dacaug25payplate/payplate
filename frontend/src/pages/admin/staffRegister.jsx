import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";

function StaffRegister() {
  const navigate = useNavigate();

  const initialForm = {
    username: "",
    password: "",
    mobileno: "",
    address: "",
    answer: "",
    role: { roleid: "" },
    question: { questionid: "" }
  };

  const [form, setForm] = useState(initialForm);
  const [questions, setQuestions] = useState([]);
  const [roles, setRoles] = useState([]);

  const [errors, setErrors] = useState({});
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState("");
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get("/api/user/staff").then((res) => setRoles(res.data));
    api.get("/api/user/questions").then((res) => setQuestions(res.data));
  }, []);

  const passwordRules = {
    length: form.password.length >= 6 && form.password.length <= 12,
    uppercase: /[A-Z]/.test(form.password),
    number: /\d/.test(form.password),
    special: /[@$!%*?&]/.test(form.password)
  };

  const isPasswordValid = Object.values(passwordRules).every(Boolean);

  const checkUsernameAvailability = async (username) => {
    if (!username.trim()) return;

    try {
      setCheckingUsername(true);
      const res = await api.get("/api/user/check-username", {
        params: { username }
      });
      setUsernameStatus(res.data ? "exists" : "available");
    } catch {
      setUsernameStatus("");
    } finally {
      setCheckingUsername(false);
    }
  };

  const validate = () => {
    let newErrors = {};

    if (!form.role.roleid) newErrors.role = "Role is required.";

    if (!form.username.trim()) newErrors.username = "Username is required.";
    else if (usernameStatus === "exists") newErrors.username = "Username already exists.";

    if (!form.password) {
      newErrors.password = "Password is required.";
      setPasswordTouched(true);
    } else if (!isPasswordValid) {
      newErrors.password = "Password does not meet all requirements.";
      setPasswordTouched(true);
    }

    if (!form.mobileno) newErrors.mobileno = "Mobile number is required.";
    else if (!/^\d{10}$/.test(form.mobileno))
      newErrors.mobileno = "Mobile number must be 10 digits.";

    if (!form.address.trim()) newErrors.address = "Address is required.";
    if (!form.question.questionid) newErrors.question = "Security question is required.";
    if (!form.answer.trim()) newErrors.answer = "Answer is required.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await api.post("/api/user/register-staff", form);
      toastr.success(`Staff account "${form.username}" created!`);
      setForm(initialForm);
      setUsernameStatus("");
      setPasswordTouched(false);
      setErrors({});
    } catch (err) {
      const msg = err.response?.data;
      if (msg === "USERNAME_EXISTS") {
        setErrors((prev) => ({ ...prev, username: "Username already exists." }));
        toastr.error("Username already exists.");
      } else if (msg === "MOBILE_EXISTS") {
        setErrors((prev) => ({ ...prev, mobileno: "Mobile number already registered." }));
        toastr.error("Mobile number already registered.");
      } else {
        toastr.error("Registration failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Register Staff Member"
        subtitle="Create a Cook or Waiter account with role-based access."
        actions={
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate("/admin/createStaff")}
          >
            <i className="bi bi-arrow-left me-1" aria-hidden="true" />
            Back to Directory
          </button>
        }
      />

      <div className="row justify-content-center">
        <div className="col-12 col-lg-9">
          <form onSubmit={submit} className="pp-card p-4 shadow-sm" noValidate>
            <div className="row g-3">
              {/* Role */}
              <div className="col-md-6">
                <label htmlFor="staff-role" className="form-label">
                  Role <span className="text-danger">*</span>
                </label>
                <select
                  id="staff-role"
                  className={`form-select ${errors.role ? "is-invalid" : ""}`}
                  value={form.role.roleid}
                  onChange={(e) => {
                    setForm({ ...form, role: { roleid: e.target.value } });
                    setErrors((prev) => ({ ...prev, role: undefined }));
                  }}
                  required
                >
                  <option value="">Select Role</option>
                  {roles.map((r) => (
                    <option key={r.roleid} value={r.roleid}>
                      {r.rolename}
                    </option>
                  ))}
                </select>
                {errors.role && <div className="invalid-feedback d-block">{errors.role}</div>}
              </div>

              {/* Username */}
              <div className="col-md-6">
                <label htmlFor="staff-username" className="form-label">
                  Username <span className="text-danger">*</span>
                </label>
                <input
                  id="staff-username"
                  type="text"
                  placeholder="Enter staff username"
                  className={`form-control ${errors.username || usernameStatus === "exists" ? "is-invalid" : usernameStatus === "available" ? "is-valid" : ""}`}
                  value={form.username}
                  onChange={(e) => {
                    setForm({ ...form, username: e.target.value });
                    setUsernameStatus("");
                    setErrors((prev) => ({ ...prev, username: undefined }));
                  }}
                  onBlur={() => checkUsernameAvailability(form.username)}
                  required
                />
                {checkingUsername && <small className="text-muted">Checking...</small>}
                {!checkingUsername && usernameStatus === "available" && !errors.username && (
                  <small className="text-success">✔ Username available</small>
                )}
                {!checkingUsername && usernameStatus === "exists" && !errors.username && (
                  <small className="text-danger">Username already exists</small>
                )}
                {errors.username && <div className="invalid-feedback d-block">{errors.username}</div>}
              </div>

              {/* Password */}
              <div className="col-md-6">
                <label htmlFor="staff-password" className="form-label">
                  Password <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <input
                    id="staff-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="6–12 characters"
                    className={`form-control ${errors.password ? "is-invalid" : ""}`}
                    maxLength={12}
                    value={form.password}
                    onChange={(e) => {
                      setForm({ ...form, password: e.target.value });
                      setPasswordTouched(true);
                      setErrors((prev) => ({ ...prev, password: undefined }));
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

                {passwordTouched && !isPasswordValid && (
                  <div className="small mt-2 p-2 rounded bg-light border">
                    <div className={passwordRules.length ? "text-success" : "text-danger"}>
                      {passwordRules.length ? "✔" : "✖"} 6–12 characters
                    </div>
                    <div className={passwordRules.uppercase ? "text-success" : "text-danger"}>
                      {passwordRules.uppercase ? "✔" : "✖"} One uppercase letter (A–Z)
                    </div>
                    <div className={passwordRules.number ? "text-success" : "text-danger"}>
                      {passwordRules.number ? "✔" : "✖"} One number (0–9)
                    </div>
                    <div className={passwordRules.special ? "text-success" : "text-danger"}>
                      {passwordRules.special ? "✔" : "✖"} One special character (@$!%*?&)
                    </div>
                  </div>
                )}

                {passwordTouched && isPasswordValid && (
                  <small className="text-success d-block mt-1">✔ Strong password</small>
                )}
                {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
              </div>

              {/* Mobile */}
              <div className="col-md-6">
                <label htmlFor="staff-mobile" className="form-label">
                  Mobile Number <span className="text-danger">*</span>
                </label>
                <input
                  id="staff-mobile"
                  type="tel"
                  inputMode="numeric"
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

              {/* Address */}
              <div className="col-12">
                <label htmlFor="staff-address" className="form-label">
                  Address <span className="text-danger">*</span>
                </label>
                <input
                  id="staff-address"
                  type="text"
                  placeholder="Residential address"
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

              {/* Question */}
              <div className="col-md-6">
                <label htmlFor="staff-question" className="form-label">
                  Security Question <span className="text-danger">*</span>
                </label>
                <select
                  id="staff-question"
                  className={`form-select ${errors.question ? "is-invalid" : ""}`}
                  value={form.question.questionid}
                  onChange={(e) => {
                    setForm({ ...form, question: { questionid: e.target.value } });
                    setErrors((prev) => ({ ...prev, question: undefined }));
                  }}
                  required
                >
                  <option value="">Select Question</option>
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
                <label htmlFor="staff-answer" className="form-label">
                  Security Answer <span className="text-danger">*</span>
                </label>
                <input
                  id="staff-answer"
                  type="text"
                  placeholder="Answer"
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

              <div className="col-12 d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate("/admin/createStaff")}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn pp-btn-primary px-4" disabled={submitting}>
                  {submitting ? "Creating Account..." : "Register Staff"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default StaffRegister;
