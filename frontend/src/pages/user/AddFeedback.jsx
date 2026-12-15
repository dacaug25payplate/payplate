import { useState } from "react";
import { useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent"
};

function AddFeedback() {
  const { orderId } = useParams();
  const user = useSelector((state) => state.user.user);
  const navigate = useNavigate();

  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comments, setComments] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitFeedback = async (e) => {
    e.preventDefault();
    if (!rating) {
      setError("Please choose a star rating before submitting.");
      return;
    }

    if (!user?.userid) {
      toastr.error("Please sign in to submit feedback.");
      return;
    }

    const data = {
      userid: user.userid,
      orderid: Number(orderId),
      rating,
      comments
    };

    setSubmitting(true);
    try {
      await api.post("/api/feedbacks", data);
      toastr.success("Thank you for sharing your feedback!");
      navigate("/user/viewmenu");
    } catch (err) {
      console.error(err);
      toastr.error("Failed to submit feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeRating = hover || rating;

  return (
    <div>
      <PageHeader
        title="Rate Your Experience"
        subtitle={`Order #${orderId}`}
      />

      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-7 col-lg-5">
          <form onSubmit={submitFeedback} className="pp-card p-4 shadow-sm" noValidate>
            <div className="text-center mb-3">
              <div className="fw-semibold mb-2">How was your meal and service?</div>
              <div
                className="d-flex justify-content-center gap-2"
                role="group"
                aria-label="Star rating"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = activeRating >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      className="btn p-1 border-0 bg-transparent"
                      style={{
                        fontSize: "2rem",
                        lineHeight: 1,
                        color: filled ? "#f59e0b" : "#cbd5e1"
                      }}
                      aria-label={`Rate ${star} out of 5 stars`}
                      aria-pressed={rating === star}
                      onClick={() => {
                        setRating(star);
                        setError("");
                      }}
                      onMouseEnter={() => setHover(star)}
                      onMouseLeave={() => setHover(0)}
                    >
                      <i className={`bi ${filled ? "bi-star-fill" : "bi-star"}`} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              <div className="small mt-2" style={{ minHeight: "20px" }}>
                {activeRating > 0 ? (
                  <span className="fw-semibold text-warning-emphasis">
                    {activeRating}/5 — {RATING_LABELS[activeRating]}
                  </span>
                ) : (
                  <span className="text-muted">Tap a star to rate</span>
                )}
              </div>
              {error && <div className="text-danger small mt-1">{error}</div>}
            </div>

            <div className="mb-3">
              <label htmlFor="feedback-comments" className="form-label">
                Comments <span className="text-muted fw-normal">(optional)</span>
              </label>
              <textarea
                id="feedback-comments"
                className="form-control"
                rows={4}
                placeholder="Tell us what you enjoyed or what we could improve..."
                value={comments}
                onChange={(e) => setComments(e.target.value)}
              />
            </div>

            <div className="d-flex flex-column gap-2">
              <button
                type="submit"
                className="btn pp-btn-primary w-100"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Feedback"}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary w-100"
                onClick={() => navigate("/user/viewmenu")}
                disabled={submitting}
              >
                Skip for Now
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AddFeedback;
