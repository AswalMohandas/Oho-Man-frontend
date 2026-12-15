import { useEffect, useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/useAuth";
import BookingStatus from "../components/BookingStatus";

const BOOKING_STATUSES = [
    { value: "all", label: "All" },
    { value: "requested", label: "Requested" },
    { value: "accepted", label: "Accepted" },
    { value: "rejected", label: "Rejected" },
    { value: "on_the_way", label: "On the Way" },
    { value: "work_started", label: "Work Started" },
    { value: "work_completed", label: "Work Completed" },
    { value: "cancelled", label: "Cancelled" }
];

const formatDate = (value) => {
    if (!value) {
        return "Not available";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
};

const formatCategory = (category) => {
    if (!category) {
        return "Category unavailable";
    }

    return category
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatLocation = (location) => {
    if (!location || typeof location !== "object") {
        return "Location unavailable";
    }

    const details = [
        location.address,
        location.city,
        location.state,
        location.postalCode
    ].filter((detail) => typeof detail === "string" && detail.trim());

    return details.length > 0 ? details.join(", ") : "Location unavailable";
};

function ManageBookings() {
    const { token } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [status, setStatus] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCurrent = true;

        const loadBookings = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await API.get("/bookings/admin", {
                    params: status === "all" ? {} : { status },
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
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
                        "Unable to load bookings."
                    );
                }
            } finally {
                if (isCurrent) {
                    setLoading(false);
                }
            }
        };

        if (token) {
            loadBookings();
        }

        return () => {
            isCurrent = false;
        };
    }, [status, token, refreshKey]);

    return (
        <main className="content-page admin-bookings-page">
            <header className="page-heading">
                <div>
                    <p className="eyebrow">ADMINISTRATION</p>
                    <h1>Manage bookings</h1>
                    <p>Review and monitor customer service bookings.</p>
                </div>

                <label className="status-filter">
                    <span>Filter by status</span>
                    <select
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                    >
                        {BOOKING_STATUSES.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                </label>
            </header>

            {loading && (
                <div className="state-panel" role="status">
                    <span className="loading-indicator" />
                    <p>Loading bookings...</p>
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
                    <h2>No bookings found</h2>
                    <p>
                        There are no bookings for the selected status.
                    </p>
                </div>
            )}

            {!loading && !error && bookings.length > 0 && (
                <section className="booking-list" aria-label="All bookings">
                    {bookings.map((booking, index) => (
                        <article
                            className="booking-card"
                            key={booking._id || `${booking.createdAt}-${index}`}
                        >
                            <div className="booking-card-heading">
                                <div>
                                    <p className="eyebrow">
                                        {booking._id
                                            ? `BOOKING #${booking._id}`
                                            : "BOOKING"}
                                    </p>
                                    <h2>
                                        {booking.service?.name || "Service unavailable"}
                                    </h2>
                                    <span className="service-category">
                                        {formatCategory(booking.service?.category)}
                                    </span>
                                </div>

                                <BookingStatus status={booking.status} />
                            </div>

                            <div className="booking-info-grid admin-booking-info">
                                <p>
                                    <span>Customer</span>
                                    <strong>{booking.customer?.name || "Customer unavailable"}</strong>
                                    <small>{booking.customer?.email || "Email unavailable"}</small>
                                </p>

                                <p>
                                    <span>Provider</span>
                                    <strong>{booking.provider?.name || "Provider unavailable"}</strong>
                                    <small>{booking.provider?.email || "Email unavailable"}</small>
                                </p>

                                <p>
                                    <span>Scheduled date and time</span>
                                    <strong>{formatDate(booking.scheduledAt)}</strong>
                                </p>

                                <p>
                                    <span>Location</span>
                                    <strong>{formatLocation(booking.location)}</strong>
                                </p>

                                <p>
                                    <span>Booking created</span>
                                    <strong>{formatDate(booking.createdAt)}</strong>
                                </p>
                            </div>

                            <p className="booking-note">
                                <strong>Customer notes:</strong>{" "}
                                {booking.customerNotes?.trim() || "No customer notes provided."}
                            </p>
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
}

export default ManageBookings;
