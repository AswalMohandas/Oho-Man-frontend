import { useEffect, useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/useAuth";
import BookingStatus from "../components/BookingStatus";

const BOOKING_STATUSES = [
    "requested",
    "accepted",
    "rejected",
    "on_the_way",
    "work_started",
    "work_completed",
    "cancelled"
];

const NEXT_STATUS = {
    accepted: "on_the_way",
    on_the_way: "work_started",
    work_started: "work_completed"
};

const NEXT_STATUS_LABEL = {
    on_the_way: "Mark on the way",
    work_started: "Mark work started",
    work_completed: "Mark work completed"
};

const formatDate = (value) => {
    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(value));
};

const formatStatus = (status) => {
    return status.replaceAll("_", " ");
};

function ProviderBookings() {
    const { token } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [status, setStatus] = useState("");
    const [rejectionReasons, setRejectionReasons] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [workingId, setWorkingId] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCurrent = true;

        const loadBookings = async () => {
            setLoading(true);
            setError("");
            const params = status ? { status } : {};

            try {
                const response = await API.get("/bookings/provider-bookings", {
                    params,
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!Array.isArray(response.data.bookings)) {
                    throw new Error("The booking list response was invalid.");
                }
                if (isCurrent) setBookings(response.data.bookings);
            } catch (requestError) {
                if (isCurrent) {
                    setError(
                        requestError.response?.status === 403
                            ? "Provider booking access requires an approved provider profile."
                            : requestError.response?.data?.message ||
                              requestError.message ||
                              "Unable to load provider bookings."
                    );
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        loadBookings();
        return () => {
            isCurrent = false;
        };
    }, [status, token, refreshKey]);

    const submitDecision = async (booking, decision) => {
        const rejectionReason = rejectionReasons[booking._id]?.trim() || "";
        if (decision === "reject" && !rejectionReason) {
            setActionError("Enter a reason before rejecting this request.");
            return;
        }

        setActionError("");
        setWorkingId(booking._id);

        const body = { decision };
        if (decision === "reject") body.rejectionReason = rejectionReason;

        try {
            await API.patch(
                `/bookings/${booking._id}/decision`,
                body,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setRefreshKey((value) => value + 1);
        } catch (requestError) {
            setActionError(
                requestError.response?.data?.message ||
                "Unable to update this booking request."
            );
        } finally {
            setWorkingId("");
        }
    };

    const updateStatus = async (booking) => {
        const nextStatus = NEXT_STATUS[booking.status];
        if (!nextStatus) return;

        setActionError("");
        setWorkingId(booking._id);

        try {
            await API.patch(
                `/bookings/${booking._id}/status`,
                { status: nextStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setRefreshKey((value) => value + 1);
        } catch (requestError) {
            setActionError(
                requestError.response?.data?.message ||
                "Unable to update the job status."
            );
        } finally {
            setWorkingId("");
        }
    };

    return (
        <main className="content-page provider-workspace">
            <header className="page-heading">
                <div>
                    <p className="eyebrow">PROVIDER WORKSPACE</p>
                    <h1>Booking requests</h1>
                    <p>Review assigned jobs and keep customers updated as work progresses.</p>
                </div>
                <label className="status-filter">
                    <span>Filter by status</span>
                    <select value={status} onChange={(event) => setStatus(event.target.value)}>
                        <option value="">All statuses</option>
                        {BOOKING_STATUSES.map((item) => (
                            <option key={item} value={item}>{formatStatus(item)}</option>
                        ))}
                    </select>
                </label>
            </header>

            {actionError && <p className="inline-error" role="alert">{actionError}</p>}

            {loading && (
                <div className="state-panel" role="status">
                    <span className="loading-indicator" />
                    <p>Loading assigned bookings…</p>
                </div>
            )}

            {!loading && error && (
                <div className="state-panel state-error" role="alert">
                    <h2>Provider bookings unavailable</h2>
                    <p>{error}</p>
                    <button
                        className="button button-secondary"
                        type="button"
                        onClick={() => setRefreshKey((value) => value + 1)}
                    >
                        Try again
                    </button>
                </div>
            )}

            {!loading && !error && bookings.length === 0 && (
                <div className="state-panel">
                    <h2>No bookings to show</h2>
                    <p>New assigned requests and active jobs will appear here.</p>
                </div>
            )}

            {!loading && !error && bookings.length > 0 && (
                <section className="booking-list" aria-label="Assigned bookings">
                    {bookings.map((booking) => {
                        const nextStatus = NEXT_STATUS[booking.status];
                        const isWorking = workingId === booking._id;

                        return (
                            <article className="booking-card" key={booking._id}>
                                <div className="booking-card-heading">
                                    <div>
                                        <p className="eyebrow">ASSIGNED JOB</p>
                                        <h2>{booking.service?.name || "Home service"}</h2>
                                    </div>
                                    <BookingStatus status={booking.status} />
                                </div>

                                <div className="booking-info-grid">
                                    <p>
                                        <span>Customer</span>
                                        <strong>{booking.customer?.name || "Customer"}</strong>
                                    </p>
                                    <p>
                                        <span>Date and time</span>
                                        <strong>{formatDate(booking.scheduledAt)}</strong>
                                    </p>
                                    <p>
                                        <span>Service location</span>
                                        <strong>
                                            {booking.location?.address}, {booking.location?.city}
                                            {booking.location?.state
                                                ? `, ${booking.location.state}`
                                                : ""}
                                            {booking.location?.postalCode
                                                ? ` ${booking.location.postalCode}`
                                                : ""}
                                        </strong>
                                    </p>
                                    <p>
                                        <span>Estimated duration</span>
                                        <strong>{booking.durationMinutes} minutes</strong>
                                    </p>
                                </div>

                                {booking.customerNotes && (
                                    <p className="booking-note">
                                        <strong>Customer note:</strong> {booking.customerNotes}
                                    </p>
                                )}

                                {booking.status === "requested" && (
                                    <div className="provider-actions">
                                        <label className="rejection-reason">
                                            <span>Reason (required to reject)</span>
                                            <textarea
                                                value={rejectionReasons[booking._id] || ""}
                                                maxLength={1000}
                                                rows={2}
                                                onChange={(event) => setRejectionReasons({
                                                    ...rejectionReasons,
                                                    [booking._id]: event.target.value
                                                })}
                                                placeholder="Briefly explain why you cannot take this job"
                                            />
                                        </label>
                                        <div className="provider-action-buttons">
                                            <button
                                                className="button button-primary"
                                                type="button"
                                                disabled={isWorking}
                                                onClick={() => submitDecision(booking, "accept")}
                                            >
                                                {isWorking ? "Updating…" : "Accept request"}
                                            </button>
                                            <button
                                                className="button button-danger-outline"
                                                type="button"
                                                disabled={isWorking || !(rejectionReasons[booking._id] || "").trim()}
                                                onClick={() => submitDecision(booking, "reject")}
                                            >
                                                Reject request
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {nextStatus && (
                                    <div className="booking-card-actions">
                                        <button
                                            className="button button-primary"
                                            type="button"
                                            disabled={isWorking}
                                            onClick={() => updateStatus(booking)}
                                        >
                                            {isWorking ? "Updating…" : NEXT_STATUS_LABEL[nextStatus]}
                                        </button>
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </section>
            )}
        </main>
    );
}

export default ProviderBookings;
