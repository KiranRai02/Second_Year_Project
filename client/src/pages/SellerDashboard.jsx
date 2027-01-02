import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import LogoutButton from "../components/LogoutButton";
import "./SellerDashboard.css";

// "key" matches property.status from the API ("all" is the total).
const FILTERS = [
  { key: "all", label: "Total" },
  { key: "pending", label: "Pending" },
  { key: "available", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "booked", label: "Booked" },
];

const formatPrice = (price) => {
  const value = Number(price);
  return Number.isFinite(value) ? value.toLocaleString("en-IN") : price;
};

function PropertyPhoto({ src, title }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <div className="sd-photo sd-photo-empty">No photo available</div>;
  }

  return (
    <img
      className="sd-photo"
      src={src}
      alt={title}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function SellerDashboard() {
  const navigate = useNavigate();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null); // { type, text }
  const [deletingId, setDeletingId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/api/properties/my-properties");

        setProperties(response.data.properties || []);
      } catch (error) {
        setError(
          error.response?.data?.message || "Unable to load your properties.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [reloadKey]);

  // Success messages fade on their own; errors stay until dismissed.
  useEffect(() => {
    if (notice?.type !== "success") return;

    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const countFor = (key) =>
    key === "all"
      ? properties.length
      : properties.filter((property) => property.status === key).length;

  const query = search.trim().toLowerCase();

  const visibleProperties = properties.filter(
    (property) =>
      (filter === "all" || property.status === filter) &&
      `${property.title ?? ""} ${property.location ?? ""}`
        .toLowerCase()
        .includes(query),
  );

  const ready = !loading && !error;

  const cancelDelete = (propertyId) => {
    setConfirmId(null);
    requestAnimationFrame(() =>
      document.getElementById(`delete-${propertyId}`)?.focus(),
    );
  };

  const handleDelete = async (propertyId) => {
    try {
      setConfirmId(null);
      setDeletingId(propertyId);
      setNotice(null);

      await api.delete(`/api/properties/${propertyId}`);

      setProperties((prevProperties) =>
        prevProperties.filter((property) => property._id !== propertyId),
      );

      setNotice({ type: "success", text: "Property deleted successfully." });
    } catch (error) {
      setNotice({
        type: "error",
        text: error.response?.data?.message || "Unable to delete property.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="seller-dashboard">
      <header className="sd-topbar">
        <div className="sd-topbar-inner">
          <p className="sd-brand">Seller Dashboard</p>
          <div className="sd-logout">
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="sd-main">
        <div className="sd-header">
          <div>
            <h1>My Properties</h1>
            <p>Track each listing from review to booking.</p>
          </div>
          <div className="sd-actions">
            <button
              type="button"
              className="sd-btn sd-btn-add"
              onClick={() => navigate("/properties/add")}
            >
              Add New Property
            </button>
            <button
              type="button"
              className="sd-btn"
              onClick={() => navigate("/seller/bookings")}
            >
              Manage Bookings
            </button>
          </div>
        </div>

        <section className="sd-overview" aria-label="Property overview">
          {ready && properties.length > 0 && (
            <div className="sd-bar" aria-hidden="true">
              {FILTERS.slice(1).map(({ key }) => (
                <i
                  key={key}
                  className={`sd-tone-${key}`}
                  style={{ flexGrow: countFor(key) }}
                  hidden={countFor(key) === 0}
                />
              ))}
            </div>
          )}

          <div className="sd-stats" role="group" aria-label="Filter by status">
            {FILTERS.map(({ key, label }) => (
              <button
                type="button"
                key={key}
                className={`sd-stat sd-tone-${key}`}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                <strong>{ready ? countFor(key) : "–"}</strong>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="sd-toolbar">
          <h2>
            {filter === "all"
              ? "All listings"
              : `${FILTERS.find(({ key }) => key === filter).label} listings`}
          </h2>
          <input
            type="search"
            className="sd-search"
            placeholder="Search by title or location"
            aria-label="Search by title or location"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {loading && (
          <div className="sd-grid" role="status" aria-label="Loading properties">
            {[1, 2, 3].map((item) => (
              <div className="sd-skeleton" key={item} />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="sd-empty" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="sd-btn sd-btn-primary"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {ready && properties.length === 0 && (
          <div className="sd-empty">
            <p>You haven't uploaded any properties yet.</p>
            <button
              type="button"
              className="sd-btn sd-btn-primary"
              onClick={() => navigate("/properties/add")}
            >
              Add New Property
            </button>
          </div>
        )}

        {ready && properties.length > 0 && visibleProperties.length === 0 && (
          <div className="sd-empty">
            <p>No properties match this filter or search.</p>
            <button
              type="button"
              className="sd-btn sd-btn-primary"
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
            >
              Show all properties
            </button>
          </div>
        )}

        {ready && visibleProperties.length > 0 && (
          <div className="sd-grid">
            {visibleProperties.map((property) => (
              <article className="sd-card" key={property._id}>
                <div className="sd-media">
                  <PropertyPhoto
                    src={property.images?.[0]?.imageUrl}
                    title={property.title}
                  />
                  <span className={`sd-status sd-status-${property.status}`}>
                    {FILTERS.find(({ key }) => key === property.status)?.label ??
                      property.status}
                  </span>
                </div>

                <div className="sd-body">
                  <p className="sd-price">Rs. {formatPrice(property.price)}</p>
                  <h3>{property.title}</h3>

                  <dl>
                    <div>
                      <dt>Location</dt>
                      <dd>{property.location}</dd>
                    </div>
                    <div>
                      <dt>Property Type</dt>
                      <dd className="sd-cap">{property.propertyType}</dd>
                    </div>
                    <div>
                      <dt>Listing Type</dt>
                      <dd className="sd-cap">{property.listingType}</dd>
                    </div>
                  </dl>

                  {confirmId === property._id ? (
                    <div
                      className="sd-confirm"
                      role="alertdialog"
                      aria-label={`Delete ${property.title}?`}
                      onKeyDown={(event) =>
                        event.key === "Escape" && cancelDelete(property._id)
                      }
                    >
                      <p>Delete this property? This cannot be undone.</p>
                      <div className="sd-actions">
                        <button
                          type="button"
                          className="sd-btn sd-btn-line"
                          onClick={() => cancelDelete(property._id)}
                          autoFocus
                        >
                          Keep it
                        </button>
                        <button
                          type="button"
                          className="sd-btn sd-btn-danger"
                          onClick={() => handleDelete(property._id)}
                          disabled={deletingId !== null}
                        >
                          Yes, delete
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="sd-actions">
                      <button
                        type="button"
                        className="sd-btn sd-btn-primary"
                        onClick={() =>
                          navigate(`/properties/edit/${property._id}`)
                        }
                        disabled={deletingId === property._id}
                      >
                        Update Property
                      </button>
                      <button
                        type="button"
                        id={`delete-${property._id}`}
                        className="sd-btn sd-btn-line sd-delete"
                        onClick={() => setConfirmId(property._id)}
                        disabled={deletingId !== null}
                      >
                        {deletingId === property._id
                          ? "Deleting..."
                          : "Delete Property"}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <div className="sd-toast-area" aria-live="polite">
        {notice && (
          <div className={`sd-toast sd-toast-${notice.type}`}>
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default SellerDashboard;