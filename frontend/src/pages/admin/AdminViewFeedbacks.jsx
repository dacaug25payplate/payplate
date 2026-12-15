import { useCallback, useEffect, useState } from "react";
import api from "../../api";
import PageHeader from "../../components/PageHeader";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

function AdminViewFeedbacks() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [users, setUsers] = useState({});
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [ratingFilter, setRatingFilter] = useState("ALL");

  const FEEDBACK_API = "/api/feedbacks";

  const fetchUserName = useCallback(async (userId) => {
    try {
      const res = await api.get(`/api/user/getusername/${userId}`);
      setUsers((prev) => (prev[userId] ? prev : { ...prev, [userId]: res.data }));
    } catch (err) {
      console.error("Username fetch failed", err);
      setUsers((prev) => (prev[userId] ? prev : { ...prev, [userId]: "Unknown User" }));
    }
  }, []);

  const fetchFeedbacks = useCallback(async () => {
    try {
      const res = await api.get(FEEDBACK_API);
      const sorted = [...res.data].sort(
        (a, b) => new Date(b.feedbackdate) - new Date(a.feedbackdate)
      );
      setFeedbacks(sorted);

      const uniqueIds = [...new Set(sorted.map((f) => f.userid))];
      uniqueIds.forEach((id) => fetchUserName(id));
    } catch {
      console.error("Failed to load feedbacks");
    } finally {
      setLoading(false);
    }
  }, [fetchUserName]);

  useEffect(() => {
    fetchFeedbacks();
    const interval = setInterval(fetchFeedbacks, 50000);
    return () => clearInterval(interval);
  }, [fetchFeedbacks]);

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const ratedFeedbacks = feedbacks.filter((f) => Number(f.rating) > 0);
  const avgRating =
    ratedFeedbacks.length > 0
      ? (ratedFeedbacks.reduce((sum, f) => sum + Number(f.rating), 0) / ratedFeedbacks.length).toFixed(1)
      : "—";
  const fiveStarCount = feedbacks.filter((f) => Number(f.rating) === 5).length;

  const filteredFeedbacks = feedbacks.filter((f) => {
    if (ratingFilter === "ALL") return true;
    return Number(f.rating) === Number(ratingFilter);
  });

  const renderComment = (feedback) => {
    if (!feedback.comments) return <span className="text-muted fst-italic">No written comment provided.</span>;

    const isExpanded = expanded[feedback.feedbackid];
    const text = feedback.comments;
    if (text.length <= 140) return text;

    return (
      <>
        {isExpanded ? text : `${text.substring(0, 140)}...`}
        <button
          type="button"
          className="btn btn-link btn-sm p-0 ms-2 align-baseline text-decoration-none fw-semibold"
          onClick={() => toggleExpand(feedback.feedbackid)}
        >
          {isExpanded ? "Show less" : "Read more"}
        </button>
      </>
    );
  };

  return (
    <div>
      <PageHeader
        title="Customer Feedback"
        subtitle="Monitor dining satisfaction scores and guest comments."
        actions={
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={fetchFeedbacks}
          >
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      {/* SUMMARY METRICS */}
      {!loading && feedbacks.length > 0 && (
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-4">
            <div className="pp-card p-3">
              <div className="small text-muted">Total Reviews</div>
              <div className="h4 fw-bold mb-0 pp-tabular">{feedbacks.length}</div>
            </div>
          </div>
          <div className="col-6 col-md-4">
            <div className="pp-card p-3">
              <div className="small text-muted">Average Rating</div>
              <div className="h4 fw-bold text-warning-emphasis mb-0 pp-tabular">
                {avgRating} <i className="bi bi-star-fill text-warning fs-6" aria-hidden="true" />
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="pp-card p-3">
              <div className="small text-muted">5-Star Reviews</div>
              <div className="h4 fw-bold text-success mb-0 pp-tabular">{fiveStarCount}</div>
            </div>
          </div>
        </div>
      )}

      {/* RATING FILTER CHIPS */}
      {!loading && feedbacks.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter by star rating">
          <button
            type="button"
            className={`pp-chip ${ratingFilter === "ALL" ? "active" : ""}`}
            onClick={() => setRatingFilter("ALL")}
          >
            All Ratings
          </button>
          {[5, 4, 3, 2, 1].map((star) => (
            <button
              key={star}
              type="button"
              className={`pp-chip ${ratingFilter === String(star) ? "active" : ""}`}
              onClick={() => setRatingFilter(String(star))}
            >
              {star} ★
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <ListSkeleton rows={4} />
      ) : filteredFeedbacks.length === 0 ? (
        <EmptyState
          icon="bi-chat-square-text"
          title="No feedback found"
          description={
            feedbacks.length === 0
              ? "Customer reviews will appear here after orders are completed and rated."
              : "No reviews match the selected star rating."
          }
        />
      ) : (
        <div className="row g-3">
          {filteredFeedbacks.map((f) => (
            <div className="col-12 col-md-6" key={f.feedbackid}>
              <article className="pp-card h-100 p-3 p-md-4 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fw-bold">{users[f.userid] || "Loading..."}</span>
                    <span className="pp-badge pp-badge-neutral pp-tabular">Order #{f.orderid}</span>
                  </div>
                  <span className="pp-badge pp-badge-ready pp-tabular">
                    {f.rating ? `${f.rating} ★` : "No Rating"}
                  </span>
                </div>

                <p className="text-secondary small mb-3 flex-grow-1" style={{ lineHeight: 1.55 }}>
                  {renderComment(f)}
                </p>

                <div className="text-muted border-top pt-2" style={{ fontSize: "0.75rem" }}>
                  <i className="bi bi-clock me-1" aria-hidden="true" />
                  {f.feedbackdate ? new Date(f.feedbackdate).toLocaleString() : "—"}
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminViewFeedbacks;
