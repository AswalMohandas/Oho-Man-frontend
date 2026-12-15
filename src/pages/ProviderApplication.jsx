
import { useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/useAuth";

function ProviderApplication() {
    const { token } = useAuth();

    const [skills, setSkills] = useState("");
    const [experienceYears, setExperienceYears] = useState("0");
    const [bio, setBio] = useState("");
    const [serviceAreas, setServiceAreas] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        const skillsArray = skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean);

        const serviceAreasArray = serviceAreas
            .split(",")
            .map((area) => area.trim())
            .filter(Boolean);

        if (skillsArray.length === 0) {
            setError("Please enter at least one skill.");
            return;
        }

        if (bio.trim().length < 20) {
            setError("Your professional bio must contain at least 20 characters.");
            return;
        }

        try {
            setLoading(true);

            const response = await API.post(
                "/providers/apply",
                {
                    skills: skillsArray,
                    experienceYears: Number(experienceYears),
                    bio: bio.trim(),
                    serviceAreas: serviceAreasArray
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMessage(
                response.data.message ||
                "Your provider application has been submitted successfully."
            );

            setSkills("");
            setExperienceYears("0");
            setBio("");
            setServiceAreas("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to submit your application. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mt-4 mb-5">
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <div className="card shadow-sm p-4">
                        <h1 className="mb-2">Become a Provider</h1>

                        <p className="text-muted mb-4">
                            Share your professional experience and apply
                            to offer services through Oho Man.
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

                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label">
                                    Skills
                                </label>

                                <input
                                    type="text"
                                    className="form-control"
                                    value={skills}
                                    onChange={(e) => setSkills(e.target.value)}
                                    placeholder="Plumbing, Pipe Repair, Tap Installation"
                                    required
                                />

                                <small className="text-muted">
                                    Separate multiple skills with commas.
                                </small>
                            </div>

                            <div className="mb-3">
                                <label className="form-label">
                                    Years of Experience
                                </label>

                                <input
                                    type="number"
                                    className="form-control"
                                    min="0"
                                    max="70"
                                    value={experienceYears}
                                    onChange={(e) =>
                                        setExperienceYears(e.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">
                                    Professional Bio
                                </label>

                                <textarea
                                    className="form-control"
                                    rows="5"
                                    minLength="20"
                                    maxLength="2000"
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    placeholder="Describe your professional experience, services, and expertise..."
                                    required
                                />

                                <small className="text-muted">
                                    Minimum 20 characters. Maximum 2000 characters.
                                </small>
                            </div>

                            <div className="mb-4">
                                <label className="form-label">
                                    Service Areas
                                </label>

                                <input
                                    type="text"
                                    className="form-control"
                                    value={serviceAreas}
                                    onChange={(e) =>
                                        setServiceAreas(e.target.value)
                                    }
                                    placeholder="Kalpetta, Vythiri, Sulthan Bathery"
                                />

                                <small className="text-muted">
                                    Enter the areas where you provide services,
                                    separated by commas.
                                </small>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary w-100"
                                disabled={loading}
                            >
                                {loading
                                    ? "Submitting Application..."
                                    : "Submit Application"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ProviderApplication;
