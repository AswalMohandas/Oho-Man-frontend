
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function ProtectedRoute({ children, allowedRoles }) {
    const { token, user } = useAuth();
    const location = useLocation();

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    const role = user?.role || "customer";
    if (allowedRoles && !allowedRoles.includes(role)) {
        const roleHome = role === "provider" ? "/provider/bookings" :
            role === "customer" ? "/home" : null;

        if (!roleHome || roleHome === location.pathname) {
            return (
                <main className="access-denied">
                    <h1>This page is not available for your account</h1>
                    <p>Your account does not have access to this workspace.</p>
                    <Link to="/profile">Go to your profile</Link>
                </main>
            );
        }

        return <Navigate to={roleHome} replace />;
    }

    return children;
}

export default ProtectedRoute;
