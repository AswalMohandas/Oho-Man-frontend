
import { useCallback, useEffect, useState } from "react";import API from "../services/api";
import { useAuth } from "../context/useAuth";

const SERVICE_CATEGORIES = [
    { value: "plumbing", label: "Plumbing" },
    { value: "electrical", label: "Electrical" },
    { value: "ac_repair", label: "AC Repair" },
    { value: "carpentry", label: "Carpentry" },
    { value: "painting", label: "Painting" },
    { value: "cleaning", label: "Cleaning" },
    { value: "other", label: "Other" }
];

const INITIAL_FORM = {
    name: "",
    category: "plumbing",
    description: "",
    startingPrice: "",
    durationMinutes: 60
};

function ManageServices() {
    const { token } = useAuth();

    const [services, setServices] = useState([]);
    const [form, setForm] = useState(INITIAL_FORM);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const authConfig = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    const fetchServices = useCallback(async () => {
    try {
        const response = await API.get("/services/admin", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        setServices(response.data.services || []);
        setError("");
    } catch (err) {
        setError(
            err.response?.data?.message ||
            "Unable to load services."
        );
    } finally {
        setLoading(false);
    }
}, [token]);

   useEffect(() => {
    if (!token) return;

    let isCancelled = false;

    API.get("/services/admin", {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
        .then((response) => {
            if (!isCancelled) {
                setServices(response.data.services || []);
                setError("");
            }
        })
        .catch((err) => {
            if (!isCancelled) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load services."
                );
            }
        })
        .finally(() => {
            if (!isCancelled) {
                setLoading(false);
            }
        });

    return () => {
        isCancelled = true;
    };
}, [token]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const resetForm = () => {
        setForm(INITIAL_FORM);
        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        const payload = {
            name: form.name.trim(),
            category: form.category,
            description: form.description.trim(),
            startingPrice: Number(form.startingPrice),
            durationMinutes: Number(form.durationMinutes)
        };

        if (
            !payload.name ||
            !payload.description ||
            !Number.isFinite(payload.startingPrice) ||
            payload.startingPrice < 0 ||
            !Number.isInteger(payload.durationMinutes) ||
            payload.durationMinutes < 15 ||
            payload.durationMinutes > 1440
        ) {
            setError("Please enter valid service details.");
            return;
        }

        try {
            setSaving(true);

            if (editingId) {
                await API.put(
                    `/services/${editingId}`,
                    payload,
                    authConfig
                );

                setMessage("Service updated successfully!");
            } else {
                await API.post(
                    "/services",
                    payload,
                    authConfig
                );

                setMessage("Service added successfully!");
            }

            resetForm();
            await fetchServices();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save service."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (service) => {
        setEditingId(service._id);

        setForm({
            name: service.name,
            category: service.category,
            description: service.description,
            startingPrice: String(service.startingPrice),
            durationMinutes: service.durationMinutes
        });

        setMessage("");
        setError("");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    const handleStatusChange = async (service) => {
        setError("");
        setMessage("");

        try {
            await API.patch(
                `/services/${service._id}/status`,
                {
                    isActive: !service.isActive
                },
                authConfig
            );

            setMessage(
                `Service ${service.isActive ? "deactivated" : "activated"} successfully!`
            );

            await fetchServices();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update service status."
            );
        }
    };

    return (
        <div className="container mt-4 mb-5">
            <h1 className="mb-2">Manage Services</h1>

            <p className="text-muted">
                Add, edit and manage the services offered on Oho Man.
            </p>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {message && (
                <div className="alert alert-success">
                    {message}
                </div>
            )}

            <div className="card shadow-sm p-4 mb-5">
                <h3 className="mb-3">
                    {editingId ? "Edit Service" : "Add New Service"}
                </h3>

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">
                            Service Name
                        </label>

                        <input
                            type="text"
                            name="name"
                            className="form-control"
                            value={form.name}
                            onChange={handleChange}
                            maxLength={100}
                            placeholder="Example: Home Plumbing"
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">
                            Category
                        </label>

                        <select
                            name="category"
                            className="form-select"
                            value={form.category}
                            onChange={handleChange}
                            required
                        >
                            {SERVICE_CATEGORIES.map((category) => (
                                <option
                                    key={category.value}
                                    value={category.value}
                                >
                                    {category.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="mb-3">
                        <label className="form-label">
                            Description
                        </label>

                        <textarea
                            name="description"
                            className="form-control"
                            value={form.description}
                            onChange={handleChange}
                            maxLength={2000}
                            rows="3"
                            placeholder="Describe the service..."
                            required
                        />
                    </div>

                    <div className="row">
                        <div className="col-md-6 mb-3">
                            <label className="form-label">
                                Starting Price (₹)
                            </label>

                            <input
                                type="number"
                                name="startingPrice"
                                className="form-control"
                                value={form.startingPrice}
                                onChange={handleChange}
                                min="0"
                                step="0.01"
                                required
                            />
                        </div>

                        <div className="col-md-6 mb-3">
                            <label className="form-label">
                                Duration (Minutes)
                            </label>

                            <input
                                type="number"
                                name="durationMinutes"
                                className="form-control"
                                value={form.durationMinutes}
                                onChange={handleChange}
                                min="15"
                                max="1440"
                                step="1"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary me-2"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : editingId
                                ? "Update Service"
                                : "Add Service"}
                    </button>

                    {editingId && (
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={resetForm}
                            disabled={saving}
                        >
                            Cancel Edit
                        </button>
                    )}
                </form>
            </div>

            <h3 className="mb-3">All Services</h3>

            {loading ? (
                <p>Loading services...</p>
            ) : services.length === 0 ? (
                <div className="alert alert-info">
                    No services found. Add your first service above.
                </div>
            ) : (
                <div className="row g-4">
                    {services.map((service) => (
                        <div
                            className="col-md-6 col-lg-4"
                            key={service._id}
                        >
                            <div className="card shadow-sm h-100">
                                <div className="card-body">
                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                        <h5 className="card-title">
                                            {service.name}
                                        </h5>

                                        <span
                                            className={`badge ${
                                                service.isActive
                                                    ? "bg-success"
                                                    : "bg-secondary"
                                            }`}
                                        >
                                            {service.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </div>

                                    <p className="text-muted mb-2">
                                        {service.category.replace("_", " ")}
                                    </p>

                                    <p className="card-text">
                                        {service.description}
                                    </p>

                                    <p className="mb-1">
                                        <strong>Starting Price:</strong>{" "}
                                        ₹{service.startingPrice}
                                    </p>

                                    <p className="mb-3">
                                        <strong>Duration:</strong>{" "}
                                        {service.durationMinutes} minutes
                                    </p>

                                    <button
                                        className="btn btn-outline-primary btn-sm me-2"
                                        onClick={() => handleEdit(service)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        className={`btn btn-sm ${
                                            service.isActive
                                                ? "btn-outline-danger"
                                                : "btn-outline-success"
                                        }`}
                                        onClick={() =>
                                            handleStatusChange(service)
                                        }
                                    >
                                        {service.isActive
                                            ? "Deactivate"
                                            : "Activate"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default ManageServices;
