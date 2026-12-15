
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const role = user?.role || "customer";

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <nav>
            <h2>
                <Link to="/" className="brand">
                    Oho Man
                </Link>
            </h2>

            <div className="nav-links">
                {user ? (
                    <>
                        <span>Welcome, {user.name}</span>

                        {role === "customer" && (
                            <>
                                <Link to="/home">Services</Link>
                                <Link to="/my-bookings">My Bookings</Link>
                                <Link to="/provider/apply">
                                    Become a Provider
                                </Link>
                            </>
                        )}

                        {role === "provider" && (
                            <Link to="/provider/bookings">
                                Provider Bookings
                            </Link>
                        )}

                        {role === "admin" && (
                            <Link to="/admin">Admin Dashboard</Link>
                        )}

                        <Link to="/profile">Profile</Link>

                        <button onClick={handleLogout}>
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login">Login</Link>
                        <Link to="/signup">Sign Up</Link>
                    </>
                )}
            </div>
        </nav>
    );
}

export default Navbar;
