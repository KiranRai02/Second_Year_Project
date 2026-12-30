import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Authentication pages
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Dashboard pages
import CustomerDashboard from "./pages/CustomerDashboard";
import SellerDashboard from "./pages/SellerDashboard";
import AdminDashboard from "./pages/AdminDashboard";

// Components
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

// Public pages
import Home from "./pages/Home";
import About from "./pages/About";
import Properties from "./pages/Properties";
import PropertyDetails from "./pages/PropertyDetails";

// Booking and payment pages
import Booking from "./pages/Booking";
import BookedPropertyDetails from "./pages/BookedPropertyDetails";
import PaymentFailed from "./pages/PaymentFailed";
import PaymentSuccess from "./pages/PaymentSuccess";

// Seller and profile pages
import PropertyForm from "./pages/PropertyForm";
import SellerApplication from "./pages/SellerApplication";
import Profile from "./pages/Profile";

import AdminPropertyReview from "./pages/AdminPropertyReview";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}

// PUBLIC LAYOUT: Navbar + Page + Footer
function MainLayout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}

// AUTHENTICATED LAYOUT: Navbar + Page
function DashboardLayout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
    <ScrollToTop />
      <Routes>
        {/* PUBLIC PAGES */}

        <Route
          path="/"
          element={
            <MainLayout>
              <Home />
            </MainLayout>
          }
        />

        <Route
          path="/about"
          element={
            <MainLayout>
              <About />
            </MainLayout>
          }
        />

        <Route
          path="/properties"
          element={
            <MainLayout>
              <Properties />
            </MainLayout>
          }
        />

        <Route
          path="/properties/:id"
          element={
            <MainLayout>
              <PropertyDetails />
            </MainLayout>
          }
        />

        {/* AUTHENTICATION PAGES - NO NAVBAR OR FOOTER */}

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* CUSTOMER BOOKING PAGES */}

        <Route
          path="/booked-property/:bookingId"
          element={
            <ProtectedRoute allowedRole="customer">
              <DashboardLayout>
                <BookedPropertyDetails />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/booking/:id"
          element={
            <ProtectedRoute allowedRole="customer">
              <DashboardLayout>
                <Booking />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/payment-failed"
          element={
            <ProtectedRoute allowedRole="customer">
              <DashboardLayout>
                <PaymentFailed />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/payment-success"
          element={
            <ProtectedRoute allowedRole="customer">
              <DashboardLayout>
                <PaymentSuccess />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* SHARED PROFILE PAGE */}

        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRole={["customer", "seller", "admin"]}>
              <DashboardLayout>
                <Profile />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* CUSTOMER PAGES */}

        <Route
          path="/customer-dashboard"
          element={
            <ProtectedRoute allowedRole="customer">
              <DashboardLayout>
                <CustomerDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/seller-application"
          element={
            <ProtectedRoute allowedRole="customer">
              <DashboardLayout>
                <SellerApplication />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* SELLER PAGES */}

        <Route
          path="/properties/add"
          element={
            <ProtectedRoute allowedRole="seller">
              <DashboardLayout>
                <PropertyForm />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/properties/edit/:id"
          element={
            <ProtectedRoute allowedRole="seller">
              <DashboardLayout>
                <PropertyForm />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/seller-dashboard"
          element={
            <ProtectedRoute allowedRole="seller">
              <DashboardLayout>
                <SellerDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* ADMIN PAGES */}

        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRole="admin">
              <DashboardLayout>
                <AdminDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/properties/review/:id"
          element={
            <ProtectedRoute allowedRole="admin">
              <DashboardLayout>
                <AdminPropertyReview />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
