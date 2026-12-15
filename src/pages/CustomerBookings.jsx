
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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

const formatDate = (value) => {
    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(value));
};

const formatStatus = (status) => {
    return status.replaceAll("_", " ");
};

function CustomerBookings() {
    const { token } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [myReviews, setMyReviews] = useState([]);
    const [reviewDrafts, setReviewDrafts] = useState({});
    const [submittingReviewId, setSubmittingReviewId] = useState("");
    const [reviewError, setReviewError] = useState("");
    const [reviewSuccess, setReviewSuccess] = useState("");

    const [status, setStatus] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [cancellingId, setCancellingId] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    // Load customer bookings
    useEffect(() => {
        let isCurrent = true;

        const loadBookings = async () => {
            setLoading(true);
            setError("");

            const params = status ? { status } : {};

            try {
                const response = await API.get("/bookings/my-bookings", {
                    params,
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (!Array.isArray(response.data.bookings)) {
                    throw new Error("The booking list response was invalid.");
                }

                if (isCurrent) {
                    setBookings(response.data.bookings);
                }
            } catch (requestError) {
                if (isCurrent) {
                    setError(
                        requestError.response?.data?.message ||
                        requestError.message ||
                        "Unable to load your bookings."
                    );
                }
            } finally {
                if (isCurrent) {
                    setLoading(false);
                }
            }
        };

        loadBookings();

        return () => {
            isCurrent = false;
        };
    }, [status, token, refreshKey]);

    // Load reviews already submitted by this customer
    useEffect(() => {
        let isCurrent = true;

        const loadMyReviews = async () => {
            try {
                const response = await API.get("/reviews/my-reviews", {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (isCurrent) {
                    setMyReviews(
                        Array.isArray(response.data.reviews)
                            ? response.data.reviews
                            : []
                    );
                }
            } catch (requestError) {
                console.error(
                    "Unable to load your reviews:",
                    requestError.response?.data?.message ||
                    requestError.message
                );
            }
        };

        if (token) {
            loadMyReviews();
        }

        return () => {
            isCurrent = false;
        };
    }, [token]);

    // Cancel a booking
    const handleCancel = async (bookingId) => {
        setActionError("");
        setCancellingId(bookingId);

        try {
            await API.patch(
                `/bookings/${bookingId}/cancel`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setRefreshKey((value) => value + 1);
        } catch (requestError) {
            setActionError(
                requestError.response?.data?.message ||
                "Unable to cancel this booking."
            );
        } finally {
            setCancellingId("");
        }
    };

    // Update a review field
    const handleReviewDraftChange = (bookingId, field, value) => {
        setReviewDrafts((previous) => ({
            ...previous,
            [bookingId]: {
                ...previous[bookingId],
                [field]: value
            }
        }));
    };

    // Submit a review
    const handleReviewSubmit = async (event, bookingId) => {
        event.preventDefault();

        setReviewError("");
        setReviewSuccess("");
        setSubmittingReviewId(bookingId);

        const draft = reviewDrafts[bookingId] || {};
        const comment = draft.comment?.trim();

        const reviewData = {
            booking: bookingId,
            rating: Number(draft.rating || 5)
        };

        if (comment) {
            reviewData.comment = comment;
        }

        try {
            const response = await API.post(
                "/reviews",
                reviewData,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            setMyReviews((previous) => [
                ...previous,
                response.data.review
            ]);

            setReviewDrafts((previous) => ({
                ...previous,
                [bookingId]: {
                    rating: "5",
                    comment: ""
                }
            }));

            setReviewSuccess(
                `Your review for ${bookingId} was submitted successfully.`
            );
        } catch (requestError) {
            setReviewError(
                requestError.response?.data?.message ||
                "Unable to submit your review. Please try again."
            );
        } finally {
            setSubmittingReviewId("");
        }
    };

    // Identify bookings that already have reviews
    const reviewedBookingIds = new Set(
        myReviews.map((review) =>
            String(review.booking?._id || review.booking)
        )
    );

    return (
        <main className="content-page">
            <header className="page-heading">
                <div>
                    <p className="eyebrow">YOUR SERVICE ACTIVITY</p>
                    <h1>My bookings</h1>
                    <p>
                        Review requests, track progress, and manage eligible bookings.
                    </p>
                </div>

                <label className="status-filter">
                    <span>Filter by status</span>

                    <select
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                    >
                        <option value="">All statuses</option>

                        {BOOKING_STATUSES.map((item) => (
                            <option key={item} value={item}>
                                {formatStatus(item)}
                            </option>
                        ))}
                    </select>
                </label>
            </header>

            {actionError && (
                <p className="inline-error" role="alert">
                    {actionError}
                </p>
            )}

            {reviewError && (
                <p className="inline-error" role="alert">
                    {reviewError}
                </p>
            )}

            {reviewSuccess && (
                <p className="inline-success" role="status">
                    {reviewSuccess}
                </p>
            )}

            {loading && (
                <div className="state-panel" role="status">
                    <span className="loading-indicator" />
                    <p>Loading your bookings…</p>
                </div>
            )}

            {!loading && error && (
                <div className="state-panel state-error" role="alert">
                    <h2>Bookings could not be loaded</h2>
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
                    <p>
                        Your service requests will appear here. New bookings are
                        currently paused until approved providers can be selected.
                    </p>

                    <Link className="button button-primary" to="/home">
                        Browse services
                    </Link>
                </div>
            )}

            {!loading && !error && bookings.length > 0 && (
                <section className="booking-list" aria-label="Your bookings">
                    {bookings.map((booking) => {
                        const canCancel = [
                            "requested",
                            "accepted"
                        ].includes(booking.status);

                        const isCompleted =
                            booking.status === "work_completed";

                        const hasReviewed =
                            reviewedBookingIds.has(String(booking._id));

                        const draft = reviewDrafts[booking._id] || {
                            rating: "5",
                            comment: ""
                        };

                        return (
                            <article className="booking-card" key={booking._id}>
                                <div className="booking-card-heading">
                                    <div>
                                        <p className="eyebrow">SERVICE REQUEST</p>
                                        <h2>
                                            {booking.service?.name || "Home service"}
                                        </h2>
                                    </div>

                                    <BookingStatus status={booking.status} />
                                </div>

                                <div className="booking-info-grid">
                                    <p>
                                        <span>Professional</span>
                                        <strong>
                                            {booking.provider?.name || "Assigned provider"}
                                        </strong>
                                    </p>

                                    <p>
                                        <span>Date and time</span>
                                        <strong>
                                            {formatDate(booking.scheduledAt)}
                                        </strong>
                                    </p>

                                    <p>
                                        <span>Location</span>
                                        <strong>
                                            {booking.location?.address},{" "}
                                            {booking.location?.city}
                                        </strong>
                                    </p>

                                    {booking.service?.startingPrice !== undefined && (
                                        <p>
                                            <span>Starting price</span>
                                            <strong>
                                                ₹{booking.service.startingPrice}
                                            </strong>
                                        </p>
                                    )}
                                </div>

                                {booking.customerNotes && (
                                    <p className="booking-note">
                                        <strong>Your note:</strong>{" "}
                                        {booking.customerNotes}
                                    </p>
                                )}

                                {booking.statusHistory?.length > 0 && (
                                    <details className="booking-history">
                                        <summary>View status history</summary>

                                        <ol>
                                            {booking.statusHistory.map((entry, index) => (
                                                <li
                                                    key={`${entry.status}-${entry.changedAt}-${index}`}
                                                >
                                                    <BookingStatus status={entry.status} />
                                                    <span>
                                                        {formatDate(entry.changedAt)}
                                                    </span>
                                                </li>
                                            ))}
                                        </ol>
                                    </details>
                                )}

                                {canCancel && (
                                    <div className="booking-card-actions">
                                        <button
                                            className="button button-danger-outline"
                                            type="button"
                                            disabled={cancellingId === booking._id}
                                            onClick={() => handleCancel(booking._id)}
                                        >
                                            {cancellingId === booking._id
                                                ? "Cancelling…"
                                                : "Cancel booking"}
                                        </button>
                                    </div>
                                )}

                                {isCompleted && (
                                    <div className="booking-review">
                                        <hr />

                                        <h3>Share your experience</h3>

                                        {hasReviewed ? (
                                            <p>
                                                <strong>Review submitted.</strong>{" "}
                                                Thank you for sharing your experience!
                                            </p>
                                        ) : (
                                            <form
                                                onSubmit={(event) =>
                                                    handleReviewSubmit(event, booking._id)
                                                }
                                            >
                                                <label>
                                                    <span>Your rating</span>

                                                    <select
                                                        value={draft.rating}
                                                        onChange={(event) =>
                                                            handleReviewDraftChange(
                                                                booking._id,
                                                                "rating",
                                                                event.target.value
                                                            )
                                                        }
                                                        required
                                                    >
                                                        <option value="5">5 - Excellent</option>
                                                        <option value="4">4 - Very good</option>
                                                        <option value="3">3 - Good</option>
                                                        <option value="2">2 - Fair</option>
                                                        <option value="1">1 - Poor</option>
                                                    </select>
                                                </label>

                                                <label>
                                                    <span>
                                                        Comment (optional)
                                                    </span>

                                                    <textarea
                                                        value={draft.comment || ""}
                                                        onChange={(event) =>
                                                            handleReviewDraftChange(
                                                                booking._id,
                                                                "comment",
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="Tell us about your experience..."
                                                        maxLength={2000}
                                                        rows={3}
                                                    />
                                                </label>

                                                <button
                                                    className="button button-primary"
                                                    type="submit"
                                                    disabled={
                                                        submittingReviewId === booking._id
                                                    }
                                                >
                                                    {submittingReviewId === booking._id
                                                        ? "Submitting..."
                                                        : "Submit review"}
                                                </button>
                                            </form>
                                        )}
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

export default CustomerBookings;
