import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

import api from "../api/axios";
import "./PropertyDetails.css";

const formatPrice = (value) => `Rs. ${Number(value).toLocaleString("en-IN")}`;

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";

// Shown if an image URL fails to load
const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
      <rect width="800" height="600" fill="#1b2c37"/>
      <g fill="none" stroke="#5d7482" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">
        <path d="M300 330l100-80 100 80"/><path d="M320 320v90h160v-90"/>
      </g>
    </svg>`
  );

const handleImageError = (e) => {
  if (e.currentTarget.src !== FALLBACK_IMAGE) {
    e.currentTarget.src = FALLBACK_IMAGE;
  }
};

/* Small inline icons (stroke follows currentColor) */
const Icon = ({ children }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const icons = {
  type: (
    <Icon>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </Icon>
  ),
  listing: (
    <Icon>
      <path d="M3 12V4h8l10 10-8 8L3 12z" />
      <circle cx="7.5" cy="8.5" r="1.2" />
    </Icon>
  ),
  area: (
    <Icon>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </Icon>
  ),
  bed: (
    <Icon>
      <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5" />
      <circle cx="7" cy="11" r="1.5" />
    </Icon>
  ),
  bath: (
    <Icon>
      <path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4v-3z" />
      <path d="M6 12V6a2 2 0 013.4-1.4M7 19l-1 2M17 19l1 2" />
    </Icon>
  ),
};

function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mapError, setMapError] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [copied, setCopied] = useState(false);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const images = property?.images ?? [];

  // Fetch property details
  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const response = await api.get(`/api/properties/${id}`);
        setProperty(response.data.property);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load property details"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  // Display property's saved location on Mapbox.
  // `loading` is a dependency so the map is created only once the
  // map container is actually in the DOM.
  useEffect(() => {
    if (loading || !property) return;

    const latitude = Number(property.coordinates?.latitude);
    const longitude = Number(property.coordinates?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return;
    }

    const accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

    if (!accessToken) {
      setMapError("Mapbox access token is missing.");
      return;
    }

    const container = mapContainerRef.current;
    if (!container) return;

    setMapError("");
    mapboxgl.accessToken = accessToken;

    let map;
    try {
      map = new mapboxgl.Map({
        container,
        style: "mapbox://styles/mapbox/streets-v12",
        center: [longitude, latitude],
        zoom: 15,
        scrollZoom: false,
      });
    } catch (err) {
      setMapError("The map couldn’t be loaded on this device.");
      return;
    }

    mapInstanceRef.current = map;

    map.addControl(new mapboxgl.NavigationControl(), "top-right");

    new mapboxgl.Marker({ color: "#c8913a" })
      .setLngLat([longitude, latitude])
      .setPopup(
        new mapboxgl.Popup({ offset: 25 }).setText(
          property.title || "Property Location"
        )
      )
      .addTo(map);

    // Make sure the canvas fills its container once layout settles
    map.on("load", () => map.resize());

    map.on("error", (e) => {
      const status = e?.error?.status;
      if (status === 401 || status === 403) {
        setMapError("The Mapbox access token isn’t valid.");
      }
    });

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => map.resize());
      resizeObserver.observe(container);
    }

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [property, loading]);

  // Lightbox controls
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const showNext = useCallback(
    () => setLightboxIndex((i) => (i + 1) % images.length),
    [images.length]
  );
  const showPrev = useCallback(
    () => setLightboxIndex((i) => (i - 1 + images.length) % images.length),
    [images.length]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") showNext();
      if (e.key === "ArrowLeft") showPrev();
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxIndex, closeLightbox, showNext, showPrev]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable (e.g. non-HTTPS); fail quietly
    }
  };

  if (loading) {
    return (
      <div className="pd-page" aria-busy="true" aria-live="polite">
        <div className="pd-skeleton pd-skeleton-hero" />
        <div className="pd-skeleton pd-skeleton-row" />
        <span className="pd-sr-only">Loading property details…</span>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="pd-page">
        <div className="pd-state">
          <h1>{error ? "We couldn’t load this property" : "Property not found"}</h1>
          <p>
            {error ||
              "This listing may have been removed or the link is incorrect."}
          </p>
          <button className="pd-btn pd-btn-dark" onClick={() => navigate(-1)}>
            Back to properties
          </button>
        </div>
      </div>
    );
  }

  const latitude = Number(property.coordinates?.latitude);
  const longitude = Number(property.coordinates?.longitude);
  const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);
  const mapsUrl = hasCoordinates
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : "";

  const facts = [
    { key: "type", label: "Property type", value: property.propertyType },
    { key: "listing", label: "Listing type", value: property.listingType },
    {
      key: "area",
      label: "Area",
      value: property.area ? `${property.area} ${property.areaUnit || ""}` : "N/A",
    },
    { key: "bed", label: "Bedrooms", value: property.bedrooms || "N/A" },
    { key: "bath", label: "Bathrooms", value: property.bathrooms || "N/A" },
  ];

  const visibleImages = images.slice(0, 5);
  const goBooking = () => navigate(`/booking/${property._id}`);

  return (
    <div className="pd-page">
      <button className="pd-back" onClick={() => navigate(-1)}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Back to properties
      </button>

      {/* Hero: gallery with title overlaid on the main photo */}
      <section
        className={`pd-hero pd-gallery-${Math.min(Math.max(visibleImages.length, 1), 5)}`}
        aria-label="Property photos"
      >
        <div className="pd-gallery">
          {visibleImages.length > 0 ? (
            visibleImages.map((image, index) => (
              <button
                key={image.publicId || index}
                type="button"
                className="pd-gallery-item"
                onClick={() => setLightboxIndex(index)}
                aria-label={`Open photo ${index + 1} of ${images.length}`}
              >
                <img
                  src={image.imageUrl}
                  alt={`${property.title} ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  onError={handleImageError}
                />
              </button>
            ))
          ) : (
            <div className="pd-gallery-empty">No images available.</div>
          )}
        </div>

        <div className="pd-caption">
          {property.listingType && (
            <span className="pd-badge">{property.listingType}</span>
          )}
          <h1>{property.title}</h1>
          <p className="pd-location">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="2" />
            </svg>
            {property.location}
          </p>
        </div>

        <div className="pd-hero-actions">
          <button type="button" className="pd-chip" onClick={copyLink}>
            <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
          </button>
          {images.length > 1 && (
            <button
              type="button"
              className="pd-chip"
              onClick={() => setLightboxIndex(0)}
            >
              View all {images.length} photos
            </button>
          )}
        </div>
      </section>

      {/* Quick facts strip */}
      <ul className="pd-facts" aria-label="Property facts">
        {facts.map((fact) => (
          <li className="pd-fact" key={fact.key}>
            <span className="pd-fact-icon">{icons[fact.key]}</span>
            <span className="pd-fact-text">
              <span className="pd-fact-value">{fact.value}</span>
              <span className="pd-fact-label">{fact.label}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="pd-layout">
        <main className="pd-main">
          <section className="pd-section">
            <h2>About this property</h2>
            <p className="pd-description">{property.description}</p>
          </section>

          <section className="pd-section">
            <div className="pd-section-head">
              <div>
                <h2>Location</h2>
                <p className="pd-muted">{property.location}</p>
              </div>
              {hasCoordinates && (
                <a
                  className="pd-link-btn"
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps
                </a>
              )}
            </div>

            {hasCoordinates ? (
              mapError ? (
                <p className="pd-notice">{mapError}</p>
              ) : (
                <div ref={mapContainerRef} className="pd-map" />
              )
            ) : (
              <p className="pd-notice">A map isn’t available for this property.</p>
            )}
          </section>
        </main>

        <aside className="pd-sidebar">
          <div className="pd-card">
            <p className="pd-card-label">
              {property.listingType ? `Price · ${property.listingType}` : "Price"}
            </p>
            <p className="pd-card-price">{formatPrice(property.price)}</p>

            <button
              className="pd-btn pd-btn-accent pd-btn-block pd-card-book"
              onClick={goBooking}
            >
              Book now
            </button>

            <div className="pd-seller">
              <div className="pd-avatar" aria-hidden="true">
                {getInitials(property.seller?.name)}
              </div>
              <div>
                <p className="pd-seller-name">{property.seller?.name || "N/A"}</p>
                <p className="pd-seller-role">Listed by</p>
              </div>
            </div>

            {property.seller?.email ? (
              <>
                <a
                  className="pd-btn pd-btn-ghost pd-btn-block"
                  href={`mailto:${property.seller.email}?subject=${encodeURIComponent(
                    `Enquiry about ${property.title}`
                  )}`}
                >
                  Email seller
                </a>
                <p className="pd-seller-email">{property.seller.email}</p>
              </>
            ) : (
              <p className="pd-seller-email">Seller email not available.</p>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile booking bar */}
      <div className="pd-mobile-bar">
        <div>
          <p className="pd-mobile-price">{formatPrice(property.price)}</p>
          <p className="pd-mobile-sub">{property.listingType}</p>
        </div>
        <button className="pd-btn pd-btn-accent" onClick={goBooking}>
          Book now
        </button>
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && images[lightboxIndex] && (
        <div
          className="pd-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Property photo viewer"
          onClick={closeLightbox}
        >
          <button
            className="pd-lightbox-close"
            onClick={closeLightbox}
            aria-label="Close photo viewer"
          >
            ✕
          </button>

          <div className="pd-lightbox-stage">
            {images.length > 1 && (
              <button
                className="pd-lightbox-nav pd-lightbox-prev"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="Previous photo"
              >
                ‹
              </button>
            )}

            <img
              src={images[lightboxIndex].imageUrl}
              alt={`${property.title} ${lightboxIndex + 1}`}
              onClick={(e) => e.stopPropagation()}
              onError={handleImageError}
            />

            {images.length > 1 && (
              <button
                className="pd-lightbox-nav pd-lightbox-next"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="Next photo"
              >
                ›
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div
              className="pd-lightbox-thumbs"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="pd-lightbox-count">
                {lightboxIndex + 1} / {images.length}
              </p>
              <div className="pd-thumb-row">
                {images.map((image, index) => (
                  <button
                    key={image.publicId || index}
                    type="button"
                    className={`pd-thumb ${index === lightboxIndex ? "is-active" : ""}`}
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`Show photo ${index + 1}`}
                    aria-current={index === lightboxIndex}
                  >
                    <img src={image.imageUrl} alt="" onError={handleImageError} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PropertyDetails;