import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import api from "../api";
import PageHeader from "../components/PageHeader";
import { ListSkeleton } from "../components/LoadingState";

function UserProfile() {
  const userId = useSelector((state) => state.user.user?.userid);

  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId) {
      setError("Please sign in to view your profile.");
      return;
    }

    let cancelled = false;
    const getUserProfile = async () => {
      try {
        const res = await api.get(`/api/user/currentuserprofile/${userId}`);
        if (!cancelled) {
          setUser(res.data);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError("Failed to load profile details.");
        }
      }
    };

    getUserProfile();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (error) {
    return (
      <div className="alert alert-warning" role="alert">
        {error}
      </div>
    );
  }

  if (!user) {
    return <ListSkeleton rows={2} />;
  }

  const initials = (user.username || "U").slice(0, 2).toUpperCase();

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Review your account details and security settings."
      />

      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <div className="pp-card p-4">
            <div className="d-flex align-items-center gap-3 pb-4 mb-4 border-bottom">
              <div
                className="pp-avatar-circle flex-shrink-0"
                style={{ width: "64px", height: "64px", fontSize: "1.375rem" }}
                aria-hidden="true"
              >
                {initials}
              </div>
              <div>
                <h2 className="h5 fw-bold mb-1">{user.username}</h2>
                <span className="pp-badge pp-badge-ready">{user.role?.rolename || "Member"}</span>
              </div>
            </div>

            <dl className="row mb-4 g-3">
              <div className="col-sm-4 text-muted small fw-semibold">Mobile Number</div>
              <dd className="col-sm-8 mb-0 pp-tabular">{user.mobileno || "—"}</dd>

              <div className="col-sm-4 text-muted small fw-semibold">Address</div>
              <dd className="col-sm-8 mb-0">{user.address || "—"}</dd>

              <div className="col-sm-4 text-muted small fw-semibold">Security Question</div>
              <dd className="col-sm-8 mb-0">{user.question?.question || "—"}</dd>
            </dl>

            <div className="d-flex justify-content-end pt-3 border-top">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => navigate("/forgetpassword")}
              >
                <i className="bi bi-shield-lock me-2" aria-hidden="true" />
                Change Password
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserProfile;
