
import { Link } from "react-router-dom";

function AdminDashboard() {
    return (
        <div className="container mt-4">
            <h1>Admin Dashboard</h1>
            <p>Welcome to the Oho Man administration workspace.</p>

            <div className="row g-4 mt-3">
                <div className="col-md-6 col-lg-4">
                    <div className="card p-4 h-100">
                        <h3>Manage Services</h3>
                        <p>Add, update, and manage the services offered on Oho Man.</p>
                        <Link to="/admin/services" className="btn btn-primary">
                            Manage Services
                        </Link>
                    </div>
                </div>

                <div className="col-md-6 col-lg-4">
                    <div className="card p-4 h-100">
                        <h3>Manage Providers</h3>
                        <p>Review provider applications and manage approvals.</p>
                        <Link to="/admin/providers" className="btn btn-primary">
                            Manage Providers
                        </Link>
                    </div>
                </div>

                <div className="col-md-6 col-lg-4">
                    <div className="card p-4 h-100">
                        <h3>Manage Bookings</h3>
                        <p>View and monitor customer bookings.</p>
                        <Link to="/admin/bookings" className="btn btn-primary">
                            Manage Bookings
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;
