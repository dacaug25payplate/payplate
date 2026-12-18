import { useEffect, useState } from "react";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { ListSkeleton } from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";

function CounterFeedbacksPage() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/api/v1/feedbacks/manage")
      .then((res) => setFeedbacks(res.data))
      .catch(() => toastr.error("Failed to load feedbacks."))
      .finally(() => setLoading(false));
  }, []);

  const avg = feedbacks.length
    ? (feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length).toFixed(1)
    : "0.0";

  return (
    <div>
      <PageHeader
        title="Guest Feedbacks"
        subtitle={`Average rating ${avg}/5 across ${feedbacks.length} completed table visits.`}
      />

      {loading ? (
        <ListSkeleton rows={4} />
      ) : feedbacks.length === 0 ? (
        <EmptyState icon="bi-chat-square-quote" title="No guest feedback yet" />
      ) : (
        <div className="pp-table-wrap shadow-sm">
          <table className="pp-table">
            <thead>
              <tr>
                <th>Table</th>
                <th>Rating</th>
                <th>Comments</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {feedbacks.map((f) => (
                <tr key={f.id}>
                  <td className="fw-bold">Table {f.tableCode}</td>
                  <td className="text-warning-emphasis fw-bold pp-tabular">{f.rating}/5 ★</td>
                  <td>{f.comments || "—"}</td>
                  <td className="small text-muted">{new Date(f.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CounterFeedbacksPage;
