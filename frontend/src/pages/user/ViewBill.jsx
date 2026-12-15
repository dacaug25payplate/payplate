import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api";
import toastr from "../../Services/toastrService";
import PageHeader from "../../components/PageHeader";
import { StatusBadge } from "../../components/StatusBadge";
import { ListSkeleton } from "../../components/LoadingState";

function ViewBill() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  const fetchBill = useCallback(async () => {
    try {
      const res = await api.get(`/api/billing/by-order/${orderId}`);
      setBill(res.data);
    } catch {
      setError("Bill has not been generated yet. Please check back shortly.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchBill();
  }, [fetchBill]);

  const payBill = async () => {
    setPaying(true);
    try {
      await api.put(`/api/billing/pay/${orderId}`);
      toastr.success("Payment successful! Thank you for dining with PayPlate.");
      navigate(`/user/addfeedback/${orderId}`);
    } catch {
      toastr.error("Payment failed. Please try again.");
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return <ListSkeleton rows={2} />;
  }

  if (error) {
    return (
      <div>
        <PageHeader
          title={`Invoice — Order #${orderId}`}
          actions={
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => navigate("/user/vieworder")}
            >
              <i className="bi bi-arrow-left me-1" aria-hidden="true" />
              Back to My Orders
            </button>
          }
        />
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      </div>
    );
  }

  const discountAmount = Math.max(0, bill.billamount + bill.tax - bill.netamount);

  return (
    <div>
      <PageHeader
        title="Order Invoice"
        subtitle={`Summary for Order #${bill.orderid}`}
        actions={
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate("/user/vieworder")}
          >
            <i className="bi bi-arrow-left me-1" aria-hidden="true" />
            Back to My Orders
          </button>
        }
      />

      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-7 col-lg-5">
          <div className="pp-card p-4 shadow-sm">
            <div className="d-flex justify-content-between align-items-start pb-3 mb-3 border-bottom">
              <div>
                <div className="fw-bold h5 mb-1 pp-tabular">Order #{bill.orderid}</div>
                <div className="small text-muted">
                  Generated {new Date(bill.generateddate).toLocaleString()}
                </div>
              </div>
              <StatusBadge status={bill.paymentstatus} />
            </div>

            <div className="d-flex flex-column gap-2 mb-3">
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Subtotal (Bill Amount)</span>
                <span className="fw-medium pp-tabular">₹{Number(bill.billamount).toFixed(2)}</span>
              </div>

              <div className="d-flex justify-content-between">
                <span className="text-secondary">Taxes</span>
                <span className="fw-medium pp-tabular">₹{Number(bill.tax).toFixed(2)}</span>
              </div>

              <div className="d-flex justify-content-between text-success">
                <span>Discount Applied</span>
                <span className="fw-medium pp-tabular">− ₹{discountAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center pt-3 border-top mb-4">
              <span className="fw-bold fs-5">Net Payable</span>
              <span className="fw-bold fs-4 text-success pp-tabular">
                ₹{Number(bill.netamount).toFixed(2)}
              </span>
            </div>

            {bill.paymentstatus === "UNPAID" ? (
              <button
                type="button"
                className="btn pp-btn-primary w-100"
                onClick={payBill}
                disabled={paying}
              >
                {paying ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <i className="bi bi-credit-card me-2" aria-hidden="true" />
                    Pay ₹{Number(bill.netamount).toFixed(2)} Now
                  </>
                )}
              </button>
            ) : (
              <div className="d-flex flex-column gap-2">
                <div className="alert alert-success py-2 small mb-0 text-center">
                  <i className="bi bi-check-circle-fill me-1" aria-hidden="true" />
                  This invoice has been paid in full.
                </div>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate(`/user/addfeedback/${orderId}`)}
                >
                  <i className="bi bi-star me-1" aria-hidden="true" />
                  Leave Feedback
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ViewBill;
