
import { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/useAuth";

const STATUSES = [
    { value: "all", label: "All Applications" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" }
];

function ManageProviders() {
    const { token } = useAuth();

    const [applications, setApplications] = useState([]);
    const [status, setStatus] = useState("pending");
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [selectedApplication, setSelectedApplication] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");

    const fetchApplications = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/providers/applications", {
                params: status === "all" ? {} : { status },
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setApplications(response.data.applications || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load provider applications."
            );
        } finally {
            setLoading(false);
        }
    }, [status, token]);

    useEffect(() => {
        let cancelled = false;

        if (!token) return;

        API.get("/providers/applications", {
            params: status === "all" ? {} : { status },
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
            .then((response) => {
                if (!cancelled) {
                    setApplications(response.data.applications || []);
                    setError("");
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load provider applications."
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [status, token]);

    const handleDecision = async (application, decision) => {
        let reason = "";

        if (decision === "reject") {
            reason = rejectionReason.trim();

            if (!reason) {
                setError("Please provide a rejection reason.");
                return;
            }

            if (reason.length > 1000) {
                setError("Rejection reason must be at most 1000 characters.");
                return;
            }
        }

        const confirmed = window.confirm(
            `Are you sure you want to ${decision} this provider application?`
        );

        if (!confirmed) return;

        try {
            setProcessingId(application._id);
            setError("");
            setMessage("");

            const payload = decision === "approve"
                ? { decision: "approve" }
                : {
                    decision: "reject",
                    rejectionReason: reason
                };

            const response = await API.patch(
                `/providers/applications/${application._id}/decision`,
                payload,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMessage(response.data.message);
            setSelectedApplication(null);
            setRejectionReason("");

            await fetchApplications();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to process provider application."
            );
        } finally {
            setProcessingId(null);
        }
    };

    const getStatusClass = (applicationStatus) => {
        if (applicationStatus === "approved") return "bg-success";
        if (applicationStatus === "rejected") return "bg-danger";
        return "bg-warning text-dark";
    };

    return (
        <div className="container mt-4 mb-5">
            <h1 className="mb-2">Manage Providers</h1>

            <p className="text-muted">
                Review provider applications and manage approval decisions.
            </p>

            {error && (
                <div className="alert alert-danger">{error}</div>
            )}

            {message && (
                <div className="alert alert-success">{message}</div>
            )}

            <div className="mb-4">
                <label className="form-label">Application Status</label>

                <select
                    className="form-select"
                    value={status}
                    onChange={(e) => {
                        setStatus(e.target.value);
                        setMessage("");
                        setError("");
                    }}
                >
                    {STATUSES.map((item) => (
                        <option key={item.value} value={item.value}>
                            {item.label}
                        </option>
                    ))}
                </select>
            </div>

            <h3 className="mb-3">
                {STATUSES.find((item) => item.value === status)?.label}
            </h3>

            {loading ? (
                <p>Loading applications...</p>
            ) : applications.length === 0 ? (
                <div className="alert alert-info">
                    No applications found for this status.
                </div>
            ) : (
                <div className="row g-4">
                    {applications.map((application) => (
                        <div
                            className="col-md-6 col-lg-4"
                            key={application._id}
                        >
                            <div className="card shadow-sm h-100">
                                <div className="card-body">
                                    <div className="d-flex justify-content-between align-items-start mb-3">
                                        <h5 className="card-title">
                                            {application.user?.name || "Unknown applicant"}
                                        </h5>

                                        <span className={`badge ${getStatusClass(application.applicationStatus)}`}>
                                            {application.applicationStatus}
                                        </span>
                                    </div>

                                    <p className="text-muted">
                                        {application.user?.email || "Email unavailable"}
                                    </p>

                                    <p>
                                        <strong>Experience:</strong>{" "}
                                        {application.experienceYears} years
                                    </p>

                                    <p>
                                        <strong>Skills:</strong>{" "}
                                        {application.skills?.join(", ") || "Not specified"}
                                    </p>

                                    <p className="card-text">
                                        {application.bio}
                                    </p>

                                    <p>
                                        <strong>Service Areas:</strong>{" "}
                                        {application.serviceAreas?.join(", ") || "Not specified"}
                                    </p>

                                    {application.applicationStatus === "pending" && (
                                        <div className="d-flex gap-2 flex-wrap">
                                            <button
                                                className="btn btn-success btn-sm"
                                                disabled={processingId === application._id}
                                                onClick={() => handleDecision(application, "approve")}
                                            >
                                                {processingId === application._id ? "Processing..." : "Approve"}
                                            </button>

                                            <button
                                                className="btn btn-outline-danger btn-sm"
                                                onClick={() => {
                                                    setSelectedApplication(application);
                                                    setRejectionReason("");
                                                    setError("");
                                                }}
                                                disabled={processingId === application._id}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    )}

                                    {application.applicationStatus === "rejected" &&
                                        application.rejectionReason && (
                                            <p className="text-danger mt-2 mb-0">
                                                <strong>Rejection reason:</strong>{" "}
                                                {application.rejectionReason}
                                            </p>
                                        )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selectedApplication && (
                <div className="card border-danger shadow-sm mt-4">
                    <div className="card-body">
                        <h4>Reject Provider Application</h4>

                        <p>
                            Applicant:{" "}
                            {selectedApplication.user?.name || "Unknown applicant"}
                        </p>

                        <label className="form-label">
                            Rejection Reason
                        </label>

                        <textarea
                            className="form-control mb-3"
                            rows="4"
                            maxLength={1000}
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Explain why this application is being rejected..."
                        />

                        <button
                            className="btn btn-danger me-2"
                            disabled={processingId === selectedApplication._id}
                            onClick={() => handleDecision(selectedApplication, "reject")}
                        >
                            Confirm Rejection
                        </button>

                        <button
                            className="btn btn-secondary"
                            onClick={() => {
                                setSelectedApplication(null);
                                setRejectionReason("");
                                setError("");
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ManageProviders;
