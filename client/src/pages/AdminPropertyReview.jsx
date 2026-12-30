
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import "./AdminPropertyReview.css";

function AdminPropertyReview() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          `/api/properties/pending/${id}`
        );

        setProperty(response.data.property);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load property details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  const handleApprove = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to approve this property listing?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      await api.patch(`/api/properties/${id}/approve`);

      alert("Property approved successfully!");

      navigate("/admin-dashboard");
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to approve property."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to reject this property listing?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      await api.patch(`/api/properties/${id}/reject`);

      alert("Property rejected successfully!");

      navigate("/admin-dashboard");
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to reject property."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const formatLabel = (value) => {
    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return "Not provided";
    }

    return value;
  };

  if (loading) {
    return (
      <div className="admin-review-page">
        <p>Loading property details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-review-page">
        <p className="admin-error">{error}</p>

        <button
          type="button"
          onClick={() => navigate("/admin-dashboard")}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!property) return null;

  const coordinates = property.coordinates;

  return (
    <div className="admin-review-page">
      {/* Header */}
      <div className="admin-review-header">
        <div>
          <p>PRIME ESTATE / ADMINISTRATION</p>
          <h1>Property Review</h1>
          <span>
            Review all submitted information before making a decision.
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate("/admin-dashboard")}
          disabled={actionLoading}
        >
          Back to Dashboard
        </button>
      </div>

      {/* Property Photographs */}
      <section className="admin-review-section">
        <h2>Property Photographs</h2>

        {property.images?.length > 0 ? (
          <>
            <div className="admin-review-gallery">
              {property.images.map((image, index) => (
                <button
                  type="button"
                  key={image.publicId || index}
                  onClick={() =>
                    setSelectedImage(image.imageUrl)
                  }
                >
                  <img
                    src={image.imageUrl}
                    alt={`${property.title} ${index + 1}`}
                  />
                </button>
              ))}
            </div>

            {selectedImage && (
              <div
                className="admin-image-overlay"
                onClick={() => setSelectedImage(null)}
              >
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  aria-label="Close image preview"
                >
                  ×
                </button>

                <img
                  src={selectedImage}
                  alt="Full property preview"
                  onClick={(event) =>
                    event.stopPropagation()
                  }
                />
              </div>
            )}
          </>
        ) : (
          <p>No property photographs uploaded.</p>
        )}
      </section>

      {/* Property Information */}
      <section className="admin-review-section">
        <h2>Property Information</h2>

        <div className="admin-review-grid">
          <div>
            <strong>Title:</strong>{" "}
            {formatLabel(property.title)}
          </div>

          <div>
            <strong>Property Type:</strong>{" "}
            {formatLabel(property.propertyType)}
          </div>

          <div>
            <strong>Listing Type:</strong>{" "}
            {formatLabel(property.listingType)}
          </div>

          <div>
            <strong>Price:</strong>{" "}
            Rs. {formatLabel(property.price)}
          </div>

          <div>
            <strong>Location:</strong>{" "}
            {formatLabel(property.location)}
          </div>

          <div>
            <strong>Area:</strong>{" "}
            {formatLabel(property.area)}{" "}
            {property.areaUnit || ""}
          </div>

          <div>
            <strong>Bedrooms:</strong>{" "}
            {formatLabel(property.bedrooms)}
          </div>

          <div>
            <strong>Bathrooms:</strong>{" "}
            {formatLabel(property.bathrooms)}
          </div>

          <div>
            <strong>Status:</strong>{" "}
            {formatLabel(property.status)}
          </div>

          <div>
            <strong>Submitted:</strong>{" "}
            {property.createdAt
              ? new Date(
                  property.createdAt
                ).toLocaleString()
              : "Not available"}
          </div>
        </div>

        <h3>Description</h3>

        <p className="admin-review-description">
          {formatLabel(property.description)}
        </p>
      </section>

      {/* Seller Information */}
      <section className="admin-review-section">
        <h2>Seller Information</h2>

        <div className="admin-review-grid">
          <div>
            <strong>Name:</strong>{" "}
            {formatLabel(property.seller?.name)}
          </div>

          <div>
            <strong>Email:</strong>{" "}
            {formatLabel(property.seller?.email)}
          </div>

          <div>
            <strong>Seller ID:</strong>{" "}
            {formatLabel(property.seller?._id)}
          </div>
        </div>
      </section>

      {/* Ownership Verification */}
      <section className="admin-review-section">
        <h2>Ownership Verification</h2>

        {property.lalpurja?.imageUrl ? (
          <div className="admin-lalpurja-preview">
            <p>Uploaded Lalpurja document</p>

            <a
              href={property.lalpurja.imageUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Ownership Document
            </a>
          </div>
        ) : (
          <p className="admin-review-warning">
            Ownership document is not available.
          </p>
        )}
      </section>

      {/* Location Coordinates */}
      <section className="admin-review-section">
        <h2>Location Coordinates</h2>

        {coordinates?.latitude !== undefined &&
        coordinates?.longitude !== undefined ? (
          <p>
            Latitude: {coordinates.latitude},
            Longitude: {coordinates.longitude}
          </p>
        ) : (
          <p>Coordinates not provided.</p>
        )}
      </section>

      {/* Admin Decision */}
      <section className="admin-review-footer">
        <div>
          <h2>Verification Decision</h2>
          <p>
            Make your decision after reviewing the property
            photographs, ownership document, seller information,
            and submitted details.
          </p>
        </div>

        <div className="admin-property-actions">
          <button
            type="button"
            className="approve-button"
            onClick={handleApprove}
            disabled={actionLoading}
          >
            {actionLoading
              ? "Processing..."
              : "Approve Property"}
          </button>

          <button
            type="button"
            className="reject-button"
            onClick={handleReject}
            disabled={actionLoading}
          >
            {actionLoading
              ? "Processing..."
              : "Reject Property"}
          </button>

          <button
            type="button"
            className="admin-review-back"
            onClick={() => navigate("/admin-dashboard")}
            disabled={actionLoading}
          >
            Return to Dashboard
          </button>
        </div>
      </section>
    </div>
  );
}

export default AdminPropertyReview;
