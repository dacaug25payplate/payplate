import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import toastr from "../Services/toastrService";

function ForgetPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [username, setUsername] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [resetToken, setResetToken] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [errors, setErrors] = useState({});
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const passwordRules = {
    length: password.length >= 6 && password.length <= 12,
    uppercase: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[@$!%*?&]/.test(password)
  };

  const isPasswordValid = Object.values(passwordRules).every(Boolean);

  const checkUsername = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!username.trim()) {
      setErrors({ username: "Username is required." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.get(`/api/user/forgot/${username.trim()}`);
      setQuestion(res.data);
      setStep(2);
    } catch (error) {
      if (!error.response) {
        setErrors({ username: "Unable to reach server. Please try again later." });
      } else if (error.response.status === 404) {
        setErrors({ username: "No account found with that username." });
      } else {
        setErrors({ username: "Something went wrong. Please try again." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (!answer.trim()) {
      setErrors({ answer: "Answer is required." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/api/user/verify", { username: username.trim(), answer });

      if (res.data?.verified && res.data?.resetToken) {
        setResetToken(res.data.resetToken);
        setErrors({});
        setStep(3);
      } else {
        setErrors({ answer: "Incorrect answer. Please try again." });
      }
    } catch (error) {
      if (!error.response) {
        setErrors({ answer: "Unable to reach server. Please try again later." });
      } else {
        setErrors({ answer: "Incorrect answer. Please try again." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const update = async (e) => {
    e.preventDefault();
    let newErrors = {};

    if (!password) {
      newErrors.password = "Password is required.";
    } else if (!isPasswordValid) {
      newErrors.password = "Password does not meet requirements.";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Confirm password is required.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    try {
      await api.post("/api/user/update", {
        username: username.trim(),
        password,
        resetToken
      });

      toastr.success("Password updated successfully.");
      navigate("/login");
    } catch {
      toastr.error("Unable to update password. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container my-auto py-3">
      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-7 col-lg-5 col-xl-4">
          <div className="pp-card p-4 shadow-sm">
            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="pp-badge pp-badge-neutral">Step {step} of 3</span>
                <div className="d-flex gap-1" aria-hidden="true">
                  {[1, 2, 3].map((s) => (
                    <span
                      key={s}
                      style={{
                        width: "22px",
                        height: "4px",
                        borderRadius: "999px",
                        backgroundColor: s <= step ? "var(--pp-primary)" : "var(--pp-border-strong)"
                      }}
                    />
                  ))}
                </div>
              </div>
              <h1 className="h4 fw-bold mb-1">Reset Password</h1>
              <p className="text-muted small mb-0">
                {step === 1 && "Enter your username to retrieve your security question."}
                {step === 2 && "Answer your security question to verify your identity."}
                {step === 3 && "Choose a strong new password for your account."}
              </p>
            </div>

            {step === 1 && (
              <form onSubmit={checkUsername} noValidate>
                <div className="mb-3">
                  <label htmlFor="fp-username" className="form-label">
                    Username
                  </label>
                  <input
                    id="fp-username"
                    type="text"
                    autoComplete="username"
                    placeholder="Enter your username"
                    className={`form-control ${errors.username ? "is-invalid" : ""}`}
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setErrors({});
                    }}
                    required
                  />
                  {errors.username && (
                    <div className="invalid-feedback d-block">{errors.username}</div>
                  )}
                </div>

                <button type="submit" className="btn pp-btn-primary w-100" disabled={submitting}>
                  {submitting ? "Checking..." : "Continue"}
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={verify} noValidate>
                <div className="p-3 rounded bg-light border mb-3">
                  <div className="small text-muted mb-1">Security Question</div>
                  <div className="fw-semibold">{question}</div>
                </div>

                <div className="mb-3">
                  <label htmlFor="fp-answer" className="form-label">
                    Your Answer
                  </label>
                  <input
                    id="fp-answer"
                    type="text"
                    placeholder="Enter your answer"
                    className={`form-control ${errors.answer ? "is-invalid" : ""}`}
                    value={answer}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      setErrors({});
                    }}
                    required
                  />
                  {errors.answer && (
                    <div className="invalid-feedback d-block">{errors.answer}</div>
                  )}
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setStep(1);
                      setErrors({});
                    }}
                    disabled={submitting}
                  >
                    Back
                  </button>
                  <button type="submit" className="btn pp-btn-primary flex-grow-1" disabled={submitting}>
                    {submitting ? "Verifying..." : "Verify Answer"}
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={update} noValidate>
                <div className="mb-3">
                  <label htmlFor="fp-new-password" className="form-label">
                    New Password
                  </label>
                  <div className="input-group">
                    <input
                      id="fp-new-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="6–12 characters"
                      className={`form-control ${errors.password ? "is-invalid" : ""}`}
                      maxLength={12}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setPasswordTouched(true);
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }}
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
                        {passwordRules.uppercase ? "✔" : "✖"} One uppercase letter
                      </div>
                      <div className={passwordRules.number ? "text-success" : "text-danger"}>
                        {passwordRules.number ? "✔" : "✖"} One number
                      </div>
                      <div className={passwordRules.special ? "text-success" : "text-danger"}>
                        {passwordRules.special ? "✔" : "✖"} One special character (@$!%*?&)
                      </div>
                    </div>
                  )}
                  {errors.password && (
                    <div className="invalid-feedback d-block">{errors.password}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="fp-confirm-password" className="form-label">
                    Confirm New Password
                  </label>
                  <input
                    id="fp-confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    className={`form-control ${errors.confirmPassword ? "is-invalid" : ""}`}
                    maxLength={12}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                    }}
                  />
                  {errors.confirmPassword && (
                    <div className="invalid-feedback d-block">{errors.confirmPassword}</div>
                  )}
                </div>

                <button type="submit" className="btn pp-btn-primary w-100" disabled={submitting}>
                  {submitting ? "Updating..." : "Update Password"}
                </button>
              </form>
            )}

            <div className="text-center mt-4 pt-3 border-top small">
              <Link to="/login" className="text-decoration-none fw-medium" style={{ color: "var(--pp-primary)" }}>
                Return to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgetPassword;
