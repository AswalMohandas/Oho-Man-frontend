import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

const SERVICE_CATEGORIES = [
    { value: "plumbing", label: "Plumbing" },
    { value: "electrical", label: "Electrical" },
    { value: "ac_repair", label: "AC repair" },
    { value: "carpentry", label: "Carpentry" },
    { value: "painting", label: "Painting" },
    { value: "cleaning", label: "Cleaning" },
    { value: "other", label: "Other" }
];

const formatPrice = (price) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
};

function Home() {
    const [services, setServices] = useState([]);
    const [searchInput, setSearchInput] = useState("");
    const [categoryInput, setCategoryInput] = useState("");
    const [filters, setFilters] = useState({ search: "", category: "" });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let isCurrent = true;
        const loadServices = async () => {
            setLoading(true);
            setError("");

            const params = {};
            if (filters.search) params.search = filters.search;
            if (filters.category) params.category = filters.category;

            try {
                const response = await API.get("/services", { params });
                if (!Array.isArray(response.data.services)) {
                    throw new Error("The service list response was invalid.");
                }
                if (isCurrent) setServices(response.data.services);
            } catch (requestError) {
                if (isCurrent) {
                    setError(
                        requestError.response?.data?.message ||
                        requestError.message ||
                        "Unable to load services."
                    );
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        loadServices();
        return () => {
            isCurrent = false;
        };
    }, [filters, refreshKey]);

    const handleSearch = (event) => {
        event.preventDefault();
        setFilters({
            search: searchInput.trim(),
            category: categoryInput
        });
    };

    return (
        <main className="marketplace-page">
            <section className="marketplace-hero">
                <div className="marketplace-hero-copy">
                    <p className="eyebrow">HOME SERVICES, MADE SIMPLE</p>
                    <h1>Find trusted help for the work your home needs.</h1>
                    <p>
                        Browse local services and keep track of every request in one place.
                    </p>
                </div>
                <div className="hero-note">
                    <span className="hero-note-icon" aria-hidden="true">OH</span>
                    <div>
                        <strong>Good work starts with the right professional.</strong>
                        <span>Explore available services below.</span>
                    </div>
                </div>
            </section>

            <section className="marketplace-section" aria-labelledby="services-title">
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">SERVICE DIRECTORY</p>
                        <h2 id="services-title">Services for your home</h2>
                        <p>Search by name or narrow the list by category.</p>
                    </div>
                </div>

                <form className="service-filters" onSubmit={handleSearch}>
                    <label className="search-field">
                        <span>Search services</span>
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            placeholder="e.g. pipe repair"
                            maxLength={100}
                        />
                    </label>
                    <label>
                        <span>Category</span>
                        <select
                            value={categoryInput}
                            onChange={(event) => setCategoryInput(event.target.value)}
                        >
                            <option value="">All categories</option>
                            {SERVICE_CATEGORIES.map((category) => (
                                <option key={category.value} value={category.value}>
                                    {category.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <button className="button button-primary" type="submit">
                        Search services
                    </button>
                </form>

                {loading && (
                    <div className="state-panel" role="status">
                        <span className="loading-indicator" />
                        <p>Finding available services…</p>
                    </div>
                )}

                {!loading && error && (
                    <div className="state-panel state-error" role="alert">
                        <h3>Services could not be loaded</h3>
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

                {!loading && !error && services.length === 0 && (
                    <div className="state-panel">
                        <h3>No matching services</h3>
                        <p>Try another search or choose a different category.</p>
                    </div>
                )}

                {!loading && !error && services.length > 0 && (
                    <div className="service-grid">
                        {services.map((service) => (
                            <article className="service-card" key={service._id}>
                                <div className="service-card-top">
                                    <span className="service-category">
                                        {SERVICE_CATEGORIES.find(
                                            (item) => item.value === service.category
                                        )?.label || service.category}
                                    </span>
                                    <span className="service-duration">
                                        {service.durationMinutes} min
                                    </span>
                                </div>
                                <h3>{service.name}</h3>
                                <p className="service-description">
                                    {service.description}
                                </p>
                                <div className="service-card-bottom">
                                    <span>
                                        <small>Starting at</small>
                                        <strong>{formatPrice(service.startingPrice)}</strong>
                                    </span>
                                    <Link
                                        className="text-link"
                                        to={`/services/${service._id}`}
                                    >
                                        View details <span aria-hidden="true">→</span>
                                    </Link>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default Home;
