
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import ChangePassword from "./pages/ChangePassword";
import CustomerBookings from "./pages/CustomerBookings";
import ServiceDetails from "./pages/ServiceDetails";
import ProviderBookings from "./pages/ProviderBookings";
import AdminDashboard from "./pages/AdminDashboard";
import ManageServices from "./pages/ManageServices";
import ManageProviders from "./pages/ManageProviders";
import ManageBookings from "./pages/ManageBookings";
import ProviderApplication from "./pages/ProviderApplication";

import Navbar from "./components/Navbar";
import AuthProvider from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import "./App.css";

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Navbar />

                <Routes>
                    <Route path="/" element={<Navigate to="/home" replace />} />

                    <Route path="/signup" element={<Signup />} />

                    <Route path="/login" element={<Login />} />

                    <Route
                        path="/home"
                        element={
                            <ProtectedRoute allowedRoles={["customer"]}>
                                <Home />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/services/:serviceId"
                        element={
                            <ProtectedRoute allowedRoles={["customer"]}>
                                <ServiceDetails />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/my-bookings"
                        element={
                            <ProtectedRoute allowedRoles={["customer"]}>
                                <CustomerBookings />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/provider/bookings"
                        element={
                            <ProtectedRoute allowedRoles={["provider"]}>
                                <ProviderBookings />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute allowedRoles={["admin"]}>
                                <AdminDashboard />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin/services"
                        element={
                            <ProtectedRoute allowedRoles={["admin"]}>
                                <ManageServices />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin/providers"
                        element={
                            <ProtectedRoute allowedRoles={["admin"]}>
                                <ManageProviders />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin/bookings"
                        element={
                            <ProtectedRoute allowedRoles={["admin"]}>
                                <ManageBookings />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/profile"
                        element={
                            <ProtectedRoute>
                                <Profile />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/change-password"
                        element={
                            <ProtectedRoute>
                                <ChangePassword />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/provider/apply"
                        element={
                            <ProtectedRoute allowedRoles={["customer"]}>
                                 <ProviderApplication />
                            </ProtectedRoute>
                        }
                    />

                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
