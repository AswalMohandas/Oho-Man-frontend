import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/useAuth";

const formatPrice = (price) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
};

const normalizeCategory = (value) => {
    return typeof value === "string"
        ? value.toLowerCase().replace(/[^a-z0-9]/g, "")
        : "";
};

const CATEGORY_SKILL_ALIASES = {
    plumbing: ["plumber"],
    electrical: ["electrician", "electrical technician"],
    acrepair: [
        "ac technician",
        "ac repair technician",
        "ac service technician",
        "air conditioning repair",
        "air conditioning technician",
        "air conditioner repair",
        "air conditioner technician"
    ],
    carpentry: ["carpenter"],
    painting: ["painter"],
    cleaning: ["cleaner"]
};

const providerMatchesCategory = (provider, category) => {
    const normalizedCategory = normalizeCategory(category);
    const acceptedSkills = [
        normalizedCategory,
        ...(CATEGORY_SKILL_ALIASES[normalizedCategory] || [])
    ].map(normalizeCategory);

    return Boolean(
        normalizedCategory &&
        Array.isArray(provider?.skills) &&
        provider.skills.some((skill) => acceptedSkills.includes(normalizeCategory(skill)))
    );
};

function ServiceDetails() {
    const { serviceId } = useParams();
    const { token, user } = useAuth();
    const [service, setService] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [providers, setProviders] = useState([]);
    const [providerReviews, setProviderReviews] = useState({});
    const [providersLoading, setProvidersLoading] = useState(true);
    const [providersError, setProvidersError] = useState("");
    const [providerRefreshKey, setProviderRefreshKey] = useState(0);
    const [selectedProviderId, setSelectedProviderId] = useState("");
    const [minScheduledAt] = useState(() => {
        const now = new Date();
        return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
    });
    const [bookingForm, setBookingForm] = useState({
        scheduledAt: "",
        address: "",
        city: "",
        postalCode: "",
        customerNotes: ""
    });
    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingError, setBookingError] = useState("");
    const [bookingSuccess, setBookingSuccess] = useState("");
    const bookingInProgress = useRef(false);
    const matchingProviders = useMemo(
        () => providers.filter((provider) => providerMatchesCategory(provider, service?.category)),
        [providers, service?.category]
    );

    useEffect(() => {
        let isCurrent = true;

        const loadService = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await API.get(`/services/${serviceId}`);
                if (!response.data.service) {
                    throw new Error("The service details response was invalid.");
                }
                if (isCurrent) setService(response.data.service);
            } catch (requestError) {
                if (isCurrent) {
                    setError(
                        requestError.response?.data?.message ||
                        requestError.message ||
                        "Unable to load service details."
                    );
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        loadService();
        return () => {
            isCurrent = false;
        };
    }, [serviceId, refreshKey]);

    useEffect(() => {
        let isCurrent = true;

        const loadProviders = async () => {
            if (!token || user?.role !== "customer") {
                setProvidersLoading(false);
                setProviders([]);
                setProvidersError("");
                setSelectedProviderId("");
                return;
            }

            if (!service?.category) return;

            setProvidersLoading(true);
            setProvidersError("");

            try {
                const response = await API.get("/providers/approved", {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!Array.isArray(response.data.providers)) {
                    throw new Error("The approved providers response was invalid.");
                }
                if (isCurrent) {
                    const approvedProviders = response.data.providers;
                    setProviders(approvedProviders);
                    setSelectedProviderId((selectedId) => {
                        if (!selectedId) return "";
                        const selectedProvider = approvedProviders.find(
                            (provider) => provider.userId === selectedId
                        );
                        return providerMatchesCategory(selectedProvider, service.category)
                            ? selectedId
                            : "";
                    });
                }
            } catch (requestError) {
                if (isCurrent) {
                    setProvidersError(
                        requestError.response?.data?.message ||
                        requestError.message ||
                        "Unable to load approved providers."
                    );
                }
            } finally {
                if (isCurrent) setProvidersLoading(false);
            }
        };

        loadProviders();
        return () => {
            isCurrent = false;
        };
    }, [token, user?.role, providerRefreshKey, service?.category]);
    useEffect(() => {
        let isCurrent = true;

        const loadProviderReviews = async () => {
            if (matchingProviders.length === 0) {
                setProviderReviews({});
                return;
            }

            setProviderReviews({});

            const reviewResults = await Promise.all(
                matchingProviders.map(async (provider) => {
                    try {
                        const response = await API.get(
                            `/reviews/provider/${provider.userId}`
                        );

                        return [
                            provider.userId,
                            {
                                reviews: Array.isArray(response.data.reviews)
                                    ? response.data.reviews
                                    : []
                            }
                        ];
                    } catch {
                        return [
                            provider.userId,
                            {
                                reviews: [],
                                error: true
                            }
                        ];
                    }
                })
            );

            if (isCurrent) {
                setProviderReviews(Object.fromEntries(reviewResults));
            }
        };

        loadProviderReviews();

        return () => {
            isCurrent = false;
        };
    }, [matchingProviders]);

    const handleBookingChange = (event) => {
        setBookingForm((current) => ({
            ...current,
            [event.target.name]: event.target.value
        }));
    };

    const handleBookingSubmit = async (event) => {
        event.preventDefault();
        if (bookingInProgress.current || bookingSuccess) return;

        setBookingError("");
        setBookingSuccess("");

        const provider = providers.find(
            (item) => item.userId === selectedProviderId
        );
        if (!provider) {
            setBookingError("Please select a provider.");
            return;
        }

        if (
            !bookingForm.address.trim() ||
            !bookingForm.city.trim() ||
            !bookingForm.postalCode.trim() ||
            !bookingForm.scheduledAt
        ) {
            setBookingError("Please complete all required booking fields.");
            return;
        }

        const scheduledDate = new Date(bookingForm.scheduledAt);
        if (
            !Number.isFinite(scheduledDate.getTime()) ||
            scheduledDate.getTime() <= Date.now()
        ) {
            setBookingError("Please choose a date and time in the future.");
            return;
        }

        bookingInProgress.current = true;
        setBookingLoading(true);

        try {
            const response = await API.post(
                "/bookings",
                {
                    service: serviceId,
                    provider: provider.userId,
                    scheduledAt: scheduledDate.toISOString(),
                    location: {
                        address: bookingForm.address.trim(),
                        city: bookingForm.city.trim(),
                        postalCode: bookingForm.postalCode.trim()
                    },
                    customerNotes: bookingForm.customerNotes.trim()
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setBookingSuccess(
                response.data.message || "Your booking request was submitted successfully."
            );
        } catch (requestError) {
            setBookingError(
                requestError.response?.data?.message ||
                requestError.message ||
                "Unable to submit your booking request."
            );
        } finally {
            bookingInProgress.current = false;
            setBookingLoading(false);
        }
    };

    return (
        <main className="content-page service-detail-page">
            <Link className="back-link" to="/home">← Back to services</Link>

            {loading && (
                <div className="state-panel" role="status">
                    <span className="loading-indicator" />
                    <p>Loading service details…</p>
                </div>
            )}

            {!loading && error && (
                <div className="state-panel state-error" role="alert">
                    <h1>Service details unavailable</h1>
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

            {!loading && !error && service && (
                <article className="service-detail-card">
                    <div className="service-detail-header">
                        <div>
                            <p className="eyebrow">SERVICE DETAILS</p>
                            <h1>{service.name}</h1>
                            <span className="service-category">{service.category}</span>
                        </div>
                        <div className="service-detail-price">
                            <small>Starting at</small>
                            <strong>{formatPrice(service.startingPrice)}</strong>
                        </div>
                    </div>

                    <p className="service-detail-description">{service.description}</p>
                    <p className="service-detail-duration">
                        Typical service duration: <strong>{service.durationMinutes} minutes</strong>
                    </p>

                    <section className="provider-actions" aria-labelledby="providers-heading">
                        <div>
                            <p className="eyebrow">BOOK THIS SERVICE</p>
                            <h2 id="providers-heading">Choose an approved professional</h2>
                        </div>

                        {!token && (
                            <aside className="booking-unavailable" role="status">
                                <strong>Log in to book this service</strong>
                                <p><Link to="/login">Log in</Link> with a customer account to see approved providers and submit a booking.</p>
                            </aside>
                        )}

                        {token && user?.role !== "customer" && (
                            <aside className="booking-unavailable" role="status">
                                <strong>Customer access required</strong>
                                <p>Only customers can select a provider and submit a booking request.</p>
                            </aside>
                        )}

                        {token && user?.role === "customer" && providersLoading && (
                            <div className="state-panel" role="status">
                                <span className="loading-indicator" />
                                <p>Loading approved providers…</p>
                            </div>
                        )}

                        {token && user?.role === "customer" && !providersLoading && providersError && (
                            <div className="state-panel state-error" role="alert">
                                <h3>Approved providers unavailable</h3>
                                <p>{providersError}</p>
                                <button
                                    className="button button-secondary"
                                    type="button"
                                    onClick={() => setProviderRefreshKey((value) => value + 1)}
                                >
                                    Try again
                                </button>
                            </div>
                        )}

                        {token && user?.role === "customer" && !providersLoading && !providersError && providers.length === 0 && (
                            <div className="state-panel">
                                <h3>No approved providers available</h3>
                                <p>Please check back later; there are currently no approved providers to book.</p>
                            </div>
                        )}

                        {token && user?.role === "customer" && !providersLoading && !providersError && providers.length > 0 && matchingProviders.length === 0 && (
                            <div className="state-panel">
                                <h3>No providers match this service</h3>
                                <p>There are no approved providers with skills matching the {service.category.replaceAll("_", " ")} category.</p>
                            </div>
                        )}

                        {token && user?.role === "customer" && !providersLoading && !providersError && matchingProviders.length > 0 && (
                            <>
                                <section className="booking-list" aria-label="Approved providers">
                                    {matchingProviders.map((provider) => (
                                        <article className="booking-card" key={provider.profileId}>
                                            <div className="booking-card-heading">
                                                <div>
                                                    <p className="eyebrow">APPROVED PROVIDER</p>
                                                    <h2>{provider.name}</h2>
                                                </div>
                                                <button
                                                    className={`button ${selectedProviderId === provider.userId ? "button-primary" : "button-secondary"}`}
                                                    type="button"
                                                    aria-pressed={selectedProviderId === provider.userId}
                                                    onClick={() => setSelectedProviderId(provider.userId)}
                                                >
                                                    {selectedProviderId === provider.userId ? "Selected" : "Select provider"}
                                                </button>
                                            </div>

                                            <div className="booking-info-grid">
                                                <p>
                                                    <span>Skills</span>
                                                    <strong>{provider.skills.join(", ")}</strong>
                                                </p>
                                                <p>
                                                    <span>Experience</span>
                                                    <strong>{provider.experienceYears} years</strong>
                                                </p>
                                                <p>
                                                    <span>Bio</span>
                                                    <strong>{provider.bio}</strong>
                                                </p>
                                                <p>
                                                    <span>Service areas</span>
                                                    <strong>{provider.serviceAreas.join(", ") || "Not specified"}</strong>
                                                </p>
                                            </div>
                                             <div className="provider-reviews">
                                                <h3>Customer Ratings &amp; Reviews</h3>

                                                {!providerReviews[provider.userId] ? (
                                                    <p>Loading reviews...</p>
                                                ) : providerReviews[provider.userId].error ? (
                                                    <p>Unable to load reviews right now.</p>
                                                ) : providerReviews[provider.userId].reviews.length > 0 ? (
                                                    <>
                                                        <p className="provider-average-rating">
                                                            ⭐ Average Rating:{" "}
                                                            <strong>
                                                                {(
                                                                    providerReviews[provider.userId].reviews.reduce(
                                                                        (total, review) =>
                                                                            total + Number(review.rating || 0),
                                                                        0
                                                                    ) /
                                                                    providerReviews[provider.userId].reviews.length
                                                                ).toFixed(1)}
                                                                /5
                                                            </strong>
                                                            {" "}(
                                                            {providerReviews[provider.userId].reviews.length} reviews)
                                                        </p>

                                                        {providerReviews[provider.userId].reviews.map((review) => (
                                                            <div
                                                                className="provider-review-item"
                                                                key={review._id}
                                                            >
                                                                <p>
                                                                    ⭐ {review.rating}/5 —{" "}
                                                                    <strong>
                                                                        {review.customer?.name || "Customer"}
                                                                    </strong>
                                                                </p>

                                                                {review.comment && (
                                                                    <p>{review.comment}</p>
                                                                )}

                                                                <small>
                                                                    {review.service?.name || "Service"} ·{" "}
                                                                    {review.createdAt &&
                                                                    Number.isFinite(new Date(review.createdAt).getTime())
                                                                        ? new Date(review.createdAt).toLocaleDateString("en-IN")
                                                                        : ""}
                                                                </small>
                                                            </div>
                                                        ))}
                                                    </>
                                                ) : (
                                                    <p>No customer reviews yet.</p>
                                                )}
                                            </div>
                                        </article>
                                    ))}
                                </section>

                                <form className="provider-actions" onSubmit={handleBookingSubmit}>
                                    <h2>Booking details</h2>

                                    {bookingError && <p className="inline-error" role="alert">{bookingError}</p>}
                                    {bookingSuccess && (
                                        <div className="booking-unavailable" role="status">
                                            <strong>Booking request submitted</strong>
                                            <p>{bookingSuccess}</p>
                                            <Link to="/my-bookings">View my bookings</Link>
                                        </div>
                                    )}

                                    <label>
                                        Scheduled date and time
                                        <input
                                            type="datetime-local"
                                            name="scheduledAt"
                                            value={bookingForm.scheduledAt}
                                            min={minScheduledAt}
                                            onChange={handleBookingChange}
                                            required
                                        />
                                    </label>

                                    <label>
                                        Service address
                                        <input
                                            type="text"
                                            name="address"
                                            value={bookingForm.address}
                                            onChange={handleBookingChange}
                                            maxLength={300}
                                            required
                                        />
                                    </label>

                                    <label>
                                        City
                                        <input
                                            type="text"
                                            name="city"
                                            value={bookingForm.city}
                                            onChange={handleBookingChange}
                                            maxLength={100}
                                            required
                                        />
                                    </label>

                                    <label>
                                        Postal code
                                        <input
                                            type="text"
                                            name="postalCode"
                                            value={bookingForm.postalCode}
                                            onChange={handleBookingChange}
                                            maxLength={20}
                                            required
                                        />
                                    </label>

                                    <label>
                                        Customer notes (optional)
                                        <textarea
                                            name="customerNotes"
                                            value={bookingForm.customerNotes}
                                            onChange={handleBookingChange}
                                            maxLength={2000}
                                        />
                                    </label>

                                    <button
                                        className="button button-primary"
                                        type="submit"
                                        disabled={bookingLoading || Boolean(bookingSuccess)}
                                    >
                                        {bookingLoading
                                            ? "Submitting booking…"
                                            : bookingSuccess
                                                ? "Booking request submitted"
                                                : "Submit booking request"}
                                    </button>
                                </form>
                            </>
                        )}
                    </section>
                </article>
            )}
        </main>
    );
}

export default ServiceDetails;
