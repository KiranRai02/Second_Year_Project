import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import LogoutButton from "../components/LogoutButton";
import "./CustomerDashboard.css";

/* ---------- helpers ---------- */

const humanize = (value) =>
  value ? String(value).replace(/_/g, " ").replace(/\s+/g, " ").trim() : "—";

const TONES = {
  success: ["approved", "paid", "completed", "verified", "refunded"],
  warning: ["pending", "processing", "under_review", "in_review"],
  danger: ["rejected", "cancelled", "canceled", "failed", "expired"],
};

const toneFor = (value) => {
  const v = String(value || "").toLowerCase();
  return Object.keys(TONES).find((tone) => TONES[tone].includes(v)) || "neutral";
};

const formatDate = (date) => {
  const d = new Date(date);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const formatMoney = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-IN")}`;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

const hasValue = (status) => status && status !== "not_required";

/* ---------- small pieces ---------- */

const Badge = ({ status, className = "" }) => (
  <span className={`badge tone-${toneFor(status)} ${className}`}>
    {humanize(status)}
  </span>
);

const BookingCard = ({ booking, onViewProperty, onViewBooking }) => {
  const propertyId = booking.property?._id;
  const showRefund = hasValue(booking.refundStatus);
  const showLateReview = hasValue(booking.latePaymentReviewStatus);

  return (
    <article className="booking-card">
      <header className="booking-top">
        <div>
          <h3>{booking.property?.title || "Property unavailable"}</h3>
          <p className="booking-date">
            Booked on {formatDate(booking.createdAt)}
          </p>
        </div>
        <Badge status={booking.bookingStatus} />
      </header>

      <dl className="booking-details">
        <div>
          <dt>Booking fee</dt>
          <dd className="fee">{formatMoney(booking.bookingFee)}</dd>
        </div>
        <div>
          <dt>Payment status</dt>
          <dd>
            <Badge status={booking.paymentStatus} />
          </dd>
        </div>
        <div>
          <dt>Payment method</dt>
          <dd className="capitalize">{humanize(booking.paymentMethod)}</dd>
        </div>
        <div>
          <dt>Transaction ID</dt>
          <dd className="mono">{booking.transactionId || "Not available"}</dd>
        </div>
      </dl>

      {(showRefund || showLateReview) && (
        <div className="booking-notes">
          {showRefund && (
            <p>
              Refund <Badge status={booking.refundStatus} />
            </p>
          )}
          {showLateReview && (
            <p>
              Late payment review{" "}
              <Badge status={booking.latePaymentReviewStatus} />
            </p>
          )}
        </div>
      )}

      <footer className="booking-actions">
        {propertyId && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onViewProperty(propertyId)}
          >
            View property
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onViewBooking(booking._id)}
        >
          View booking details
        </button>
      </footer>
    </article>
  );
};

/* ---------- component ---------- */

function CustomerDashboard() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const user = useMemo(readUser, []);
  const firstName = String(user?.name || user?.fullName || user?.firstName || "")
    .trim()
    .split(" ")[0];

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/api/bookings/my-bookings");
      setBookings(response.data.bookings || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "We couldn't load your bookings. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Summary counts only active bookings
  const stats = useMemo(() => {
    const count = (status) =>
      bookings.filter((b) => b.bookingStatus === status).length;
    const pending = count("pending");
    const approved = count("approved");
    return [
      { label: "Active bookings", value: pending + approved },
      { label: "Awaiting approval", value: pending },
      { label: "Approved", value: approved },
    ];
  }, [bookings]);

  // Filter tabs are built from the statuses that actually exist
  const filters = useMemo(() => {
    const counts = {};
    bookings.forEach((b) => {
      counts[b.bookingStatus] = (counts[b.bookingStatus] || 0) + 1;
    });
    return [
      { key: "all", label: "All", count: bookings.length },
      ...Object.entries(counts).map(([key, count]) => ({
        key,
        label: humanize(key),
        count,
      })),
    ];
  }, [bookings]);

  const visibleBookings =
    filter === "all"
      ? bookings
      : bookings.filter((b) => b.bookingStatus === filter);

  const showContent = !loading && !error && bookings.length > 0;

  return (
    <div className="customer-dashboard">
      {/* ===== Header ===== */}
      <header className="dashboard-hero">
        <div className="hero-inner">
          <div className="hero-text">
            <p className="hero-greeting">
              {greeting()}
              {firstName ? `, ${firstName}` : ""}
            </p>
            <h1>Your bookings</h1>
            <p className="dashboard-subtitle">
              Follow approvals, payments and refunds for each property you have
              booked.
            </p>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => navigate("/properties")}
            >
              Browse properties
            </button>

            {user?.role === "customer" && (
              <button
                type="button"
                className="btn btn-light"
                onClick={() => navigate("/seller-application")}
              >
                Become a seller
              </button>
            )}

          </div>
        </div>
      </header>

      <main className="dashboard-body">
        {/* ===== Summary ===== */}
        <section className="booking-summary" aria-label="Booking summary">
          {stats.map((stat) => (
            <div className="summary-item" key={stat.label}>
              <p className="summary-value">{loading ? "–" : stat.value}</p>
              <h2 className="summary-label">{stat.label}</h2>
            </div>
          ))}
        </section>

        {/* ===== History ===== */}
        <section className="booking-history" aria-labelledby="history-title">
          <div className="history-header">
            <h2 id="history-title">Booking history</h2>

            {showContent && (
              <div className="filter-tabs" role="group" aria-label="Filter bookings">
                {filters.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={filter === f.key}
                    className={`filter-tab ${filter === f.key ? "active" : ""}`}
                    onClick={() => setFilter(f.key)}
                  >
                    {f.label}
                    <span className="filter-count">{f.count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading && (
            <div className="booking-list" aria-busy="true" aria-live="polite">
              <span className="sr-only">Loading bookings…</span>
              {[1, 2, 3].map((n) => (
                <div className="booking-card skeleton" key={n}>
                  <div className="sk-line sk-title" />
                  <div className="sk-line" />
                  <div className="sk-line sk-short" />
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="state-panel state-error" role="alert">
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={fetchBookings}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && bookings.length === 0 && (
            <div className="state-panel">
              <h3>No bookings yet</h3>
              <p>Once you book a property, its status will appear here.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate("/properties")}
              >
                Browse properties
              </button>
            </div>
          )}

          {showContent && (
            <div className="booking-list">
              {visibleBookings.map((booking) => (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  onViewProperty={(id) => navigate(`/properties/${id}`)}
                  onViewBooking={(id) => navigate(`/booked-property/${id}`)}
                />
              ))}

              {visibleBookings.length === 0 && (
                <p className="state-panel state-inline">
                  No bookings with this status.
                </p>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default CustomerDashboard;