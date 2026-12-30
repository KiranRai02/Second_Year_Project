import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import "./BookedPropertyDetails.css";

/* ---------- helpers (same rules as the dashboard) ---------- */

const NOT_SPECIFIED = "Not specified";

const humanize = (value) =>
  value
    ? String(value).replace(/_/g, " ").replace(/\s+/g, " ").trim()
    : NOT_SPECIFIED;

const TONES = {
  success: ["approved", "paid", "completed", "verified", "refunded"],
  warning: ["pending", "processing", "under_review", "in_review"],
  danger: ["rejected", "cancelled", "canceled", "failed", "expired"],
};

const toneFor = (value) => {
  const v = String(value || "").toLowerCase();
  return (
    Object.keys(TONES).find((tone) => TONES[tone].includes(v)) || "neutral"
  );
};

const formatMoney = (amount) =>
  amount === undefined || amount === null || amount === ""
    ? NOT_SPECIFIED
    : `Rs. ${Number(amount).toLocaleString("en-IN")}`;

const formatDate = (date) => {
  const d = new Date(date);
  return Number.isNaN(d.getTime())
    ? "Not available"
    : d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

/* ---------- small pieces ---------- */

const Icon = ({ children, size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const PinIcon = () => (
  <Icon size={18}>
    <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Icon>
);
const HomeIcon = () => (
  <Icon>
    <path d="M3 11l9-8 9 8" />
    <path d="M5 10v10h14V10" />
  </Icon>
);
const TagIcon = () => (
  <Icon>
    <path d="M20 12l-8 8-9-9V3h8z" />
    <circle cx="7.5" cy="7.5" r="1.2" />
  </Icon>
);
const AreaIcon = () => (
  <Icon>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </Icon>
);
const BedIcon = () => (
  <Icon>
    <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
    <circle cx="7" cy="11" r="1.5" />
  </Icon>
);
const BathIcon = () => (
  <Icon>
    <path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
    <path d="M6 12V6a2 2 0 0 1 3.5-1.3M7 19l-1 2M17 19l1 2" />
  </Icon>
);
const CheckIcon = () => (
  <Icon size={14}>
    <path d="M5 12.5l4.5 4.5L19 7" />
  </Icon>
);
const ClockIcon = () => (
  <Icon size={14}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
);
const CrossIcon = () => (
  <Icon size={14}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);
const PrintIcon = () => (
  <Icon size={16}>
    <path d="M7 9V3h10v6M7 17H4v-6h16v6h-3M7 14h10v7H7z" />
  </Icon>
);
const ArrowLeftIcon = () => (
  <Icon size={16}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Icon>
);

const Badge = ({ status }) => (
  <span className={`badge tone-${toneFor(status)}`}>{humanize(status)}</span>
);

const Step = ({ label, status }) => {
  const tone = toneFor(status);
  return (
    <li className={`step tone-${tone}`}>
      <span className="step-dot">
        {tone === "success" ? (
          <CheckIcon />
        ) : tone === "danger" ? (
          <CrossIcon />
        ) : (
          <ClockIcon />
        )}
      </span>
      <span className="step-label">{label}</span>
      <span className="step-value">{humanize(status)}</span>
    </li>
  );
};

const CopyButton = ({ text, label }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable – ignore */
    }
  };

  return (
    <button
      type="button"
      className="copy"
      onClick={copy}
      aria-label={`Copy ${label}`}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
};

/* ---------- component ---------- */

function BookedPropertyDetails() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const fetchBookedProperty = async () => {
      try {
        setLoading(true);
        setError("");
        setActiveImage(0);

        const response = await api.get(
          `/api/bookings/${bookingId}/property-details`,
        );

        setProperty(response.data.property);
        setBooking(response.data.booking);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "We couldn't load this booking. Check your connection and try again.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchBookedProperty();
  }, [bookingId]);

  const goBack = () => navigate("/customer-dashboard");

  const BackRow = (
    <div className="wrap back-row">
      <button type="button" className="back" onClick={goBack}>
        <ArrowLeftIcon /> Back to dashboard
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="bp" aria-busy="true" aria-live="polite">
        {BackRow}
        <div className="wrap">
          <div className="skeleton sk-title" />
          <div className="skeleton sk-stage" />
        </div>
        <span className="sr-only">Loading booking details…</span>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="bp">
        {BackRow}
        <div className="message" role="alert">
          <h2>Booking details unavailable</h2>
          <p>{error || "We couldn't find the property for this booking."}</p>
          <button type="button" className="btn btn-primary" onClick={goBack}>
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const images = (property.images || []).filter((img) => img?.imageUrl);
  const hasImages = images.length > 0;
  const current = hasImages
    ? images[Math.min(activeImage, images.length - 1)]
    : null;

  /* every row uses the same markup, so spacing and alignment stay identical */
  const facts = [
    { label: "Property type", value: humanize(property.propertyType), icon: <HomeIcon />, cap: true },
    { label: "Listing type", value: humanize(property.listingType), icon: <TagIcon />, cap: true },
    {
      label: "Area",
      value: property.area
        ? `${property.area} ${property.areaUnit || ""}`.trim()
        : NOT_SPECIFIED,
      icon: <AreaIcon />,
    },
    { label: "Bedrooms", value: property.bedrooms ?? "N/A", icon: <BedIcon /> },
    { label: "Bathrooms", value: property.bathrooms ?? "N/A", icon: <BathIcon /> },
  ];

  const hasBookingFee = booking?.bookingFee != null;

  const showPhoto = (step) =>
    setActiveImage((i) => (i + step + images.length) % images.length);

  const onGalleryKey = (e) => {
    if (images.length < 2) return;
    if (e.key === "ArrowLeft") showPhoto(-1);
    if (e.key === "ArrowRight") showPhoto(1);
  };

  return (
    <div className="bp">
      {BackRow}

      <div className="wrap">
        {/* ===== Heading ===== */}
        <header className="heading">
          <div>
            <h1>{property.title}</h1>
            {property.location && (
              <p className="location">
                <PinIcon />
                {property.location}
              </p>
            )}
          </div>
          <Badge status={booking?.bookingStatus} />
        </header>

        {/* ===== Gallery ===== */}
        <section
          className="gallery"
          aria-label="Property photos"
          tabIndex={hasImages && images.length > 1 ? 0 : undefined}
          onKeyDown={onGalleryKey}
        >
          <div className="stage">
            {current ? (
              <img
                src={current.imageUrl}
                alt={`${property.title} – photo ${activeImage + 1}`}
              />
            ) : (
              <div className="stage-empty">No photos available</div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="arrow arrow-prev"
                  aria-label="Previous photo"
                  onClick={() => showPhoto(-1)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="arrow arrow-next"
                  aria-label="Next photo"
                  onClick={() => showPhoto(1)}
                >
                  ›
                </button>
                <span className="counter" aria-live="polite">
                  {activeImage + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {images.length > 1 && (
            <ul className="thumbs">
              {images.map((image, index) => (
                <li key={image._id || image.imageUrl || index}>
                  <button
                    type="button"
                    className="thumb"
                    aria-current={index === activeImage}
                    aria-label={`Show photo ${index + 1}`}
                    onClick={() => setActiveImage(index)}
                  >
                    <img src={image.imageUrl} alt="" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ===== Content ===== */}
        <main className="layout">
          <div className="main-col">
            <section className="panel">
              <h2>Property overview</h2>
              <div className="price-row">
                <span className="price-label">Listed price</span>
                <span className="price">{formatMoney(property.price)}</span>
              </div>
              <dl className="facts">
                {facts.map((item) => (
                  <div className="fact" key={item.label}>
                    <dt>
                      <span className="fact-icon">{item.icon}</span>
                      {item.label}
                    </dt>
                    <dd className={item.cap ? "cap" : ""}>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="panel">
              <h2>Description</h2>
              <p className="description">
                {property.description || "No description provided."}
              </p>
            </section>
          </div>

          {/* ===== Booking summary ===== */}
          <aside className="receipt" aria-label="Booking information">
            <div className="receipt-head">
              <h2>Booking summary</h2>
              <p className="receipt-fee-label">
                {hasBookingFee ? "Booking fee" : "Status"}
              </p>
              <p className="receipt-fee cap">
                {hasBookingFee
                  ? formatMoney(booking.bookingFee)
                  : humanize(booking?.bookingStatus)}
              </p>
            </div>

            <ul className="steps" aria-label="Progress">
              <Step label="Booking" status={booking?.bookingStatus} />
              <Step label="Payment" status={booking?.paymentStatus} />
            </ul>

            <dl className="rows">
              {booking?.paymentMethod && (
                <div className="row">
                  <dt>Payment method</dt>
                  <dd className="cap">{humanize(booking.paymentMethod)}</dd>
                </div>
              )}
              <div className="row">
                <dt>Booked on</dt>
                <dd>{formatDate(booking?.createdAt)}</dd>
              </div>
              <div className="row row-stack">
                <dt>Booking ID</dt>
                <dd>
                  <span className="mono">{booking?._id || "Not available"}</span>
                  {booking?._id && (
                    <CopyButton text={booking._id} label="booking ID" />
                  )}
                </dd>
              </div>
              {booking?.transactionId && (
                <div className="row row-stack">
                  <dt>Transaction ID</dt>
                  <dd>
                    <span className="mono">{booking.transactionId}</span>
                    <CopyButton
                      text={booking.transactionId}
                      label="transaction ID"
                    />
                  </dd>
                </div>
              )}
            </dl>

            <div className="receipt-foot">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.print()}
              >
                <PrintIcon /> Print receipt
              </button>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}

export default BookedPropertyDetails;