
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import API from "../services/api";

function Profile() {
    const { user, token, updateUser } = useAuth();

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || "",
        email: user?.email || ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleEdit = () => {
        setFormData({
            name: user?.name || "",
            email: user?.email || ""
        });

        setMessage("");
        setIsEditing(true);
    };

    const handleCancel = () => {
        setFormData({
            name: user?.name || "",
            email: user?.email || ""
        });

        setMessage("");
        setIsEditing(false);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setMessage("");
        setLoading(true);

        try {
            const response = await API.put(
                "/auth/update-profile",
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            updateUser(response.data.user);

            setMessage("Profile updated successfully!");
            setIsEditing(false);

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Profile update failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2>My Profile</h2>

                {!isEditing ? (
                    <>
                        <h3>{user?.name || "User"}</h3>

                        <p style={{ marginTop: "15px" }}>
                            <strong>Email:</strong> {user?.email || "Not available"}
                        </p>

                        <button
                            onClick={handleEdit}
                            style={{ marginTop: "25px" }}
                        >
                            Edit Profile
                        </button>
                    </>
                ) : (
                    <form onSubmit={handleSave}>
                        <input
                            type="text"
                            name="name"
                            placeholder="Full Name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />

                        <input
                            type="email"
                            name="email"
                            placeholder="Email Address"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                            type="button"
                            onClick={handleCancel}
                            disabled={loading}
                            style={{
                                background: "#6b7280",
                                marginTop: "10px"
                            }}
                        >
                            Cancel
                        </button>
                    </form>
                )}

                {message && (
                    <p className="auth-message">{message}</p>
                )}

                <Link
                    to="/home"
                    style={{
                        display: "inline-block",
                        marginTop: "25px",
                        padding: "12px 25px",
                        background: "#2563eb",
                        color: "white",
                        borderRadius: "7px",
                        fontWeight: "600"
                    }}
                >
                    Back to Home
                </Link>
            </div>
        </div>
    );
}

export default Profile;
