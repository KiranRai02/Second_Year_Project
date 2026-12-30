
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import LogoutButton from "../components/LogoutButton";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  // Pending properties
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Seller applications
  const [applications, setApplications] = useState([]);
  const [applicationLoading, setApplicationLoading] = useState(true);
  const [applicationError, setApplicationError] = useState("");

  // Seller verification document previews
  const [documentPreviews, setDocumentPreviews] = useState({});
  const [documentLoading, setDocumentLoading] = useState({});
  const [documentErrors, setDocumentErrors] = useState({});

  // Cloudinary cleanup
  const [cleanupRecords, setCleanupRecords] = useState([]);
  const [cleanupLoading, setCleanupLoading] = useState(true);
  const [cleanupError, setCleanupError] = useState("");
  const [retryingId, setRetryingId] = useState(null);

  // Fetch pending properties
  const fetchPendingProperties = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/properties/pending");
      setProperties(response.data.properties || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load pending properties."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch seller applications
  const fetchSellerApplications = async () => {
    try {
      setApplicationLoading(true);
      setApplicationError("");

      const response = await api.get(
        "/api/admin/seller-applications"
      );

      setApplications(response.data.applications || []);
    } catch (err) {
      setApplicationError(
        err.response?.data?.message ||
          "Failed to load seller applications."
      );
    } finally {
      setApplicationLoading(false);
    }
  };

  // Fetch Cloudinary cleanup records
  const fetchCloudinaryCleanup = async () => {
    try {
      setCleanupLoading(true);
      setCleanupError("");

      const response = await api.get(
        "/api/admin/cloudinary-cleanup"
      );

      setCleanupRecords(response.data.records || []);
    } catch (err) {
      setCleanupError(
        err.response?.data?.message ||
          "Failed to load Cloudinary cleanup records."
      );
    } finally {
      setCleanupLoading(false);
    }
  };

  // Review seller application
  const handleApplicationReview = async (id, status) => {
    const action =
      status === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this seller application?`
    );

    if (!confirmed) return;

    try {
      await api.patch(
        `/api/admin/seller-applications/${id}`,
        { status }
      );

      alert(`Seller application ${status} successfully!`);

      fetchSellerApplications();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          `Failed to ${action} seller application.`
      );
    }
  };

  // Fetch secure seller verification document
  const handleViewDocument = async (
    applicationId,
    documentType
  ) => {
    const key = `${applicationId}-${documentType}`;

    try {
      setDocumentLoading((prev) => ({
        ...prev,
        [key]: true,
      }));

      setDocumentErrors((prev) => ({
        ...prev,
        [key]: "",
      }));

      const response = await api.get(
        `/api/admin/seller-applications/${applicationId}/documents/${documentType}`
      );

      setDocumentPreviews((prev) => ({
        ...prev,
        [key]: {
          url: response.data.documentUrl,
          format: response.data.format,
          expiresAt: response.data.expiresAt,
        },
      }));
    } catch (err) {
      setDocumentErrors((prev) => ({
        ...prev,
        [key]:
          err.response?.data?.message ||
          "Failed to load verification document.",
      }));
    } finally {
      setDocumentLoading((prev) => ({
        ...prev,
        [key]: false,
      }));
    }
  };

  // Render secure verification document
  const renderVerificationDocument = (
    application,
    documentType,
    title
  ) => {
    const key = `${application._id}-${documentType}`;

    const preview = documentPreviews[key];
    const isLoading = documentLoading[key];
    const error = documentErrors[key];

    const isPdf =
      preview?.format?.toLowerCase() === "pdf";

    return (
      <div
        className="admin-document-item"
        key={documentType}
      >
        <p>{title}</p>

        {!preview && (
          <button
            type="button"
            className="admin-document-link"
            disabled={isLoading}
            onClick={() =>
              handleViewDocument(
                application._id,
                documentType
              )
            }
          >
            {isLoading
              ? "Loading Document..."
              : "Preview Document"}
          </button>
        )}

        {error && (
          <p className="admin-error">{error}</p>
        )}

        {preview && (
          <>
            {isPdf ? (
              <iframe
                src={preview.url}
                title={title}
                className="admin-document-pdf"
              />
            ) : (
              <img
                src={preview.url}
                alt={title}
              />
            )}

            <a
              href={preview.url}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-document-link"
            >
              Open Full Document
            </a>

            <button
              type="button"
              className="admin-document-link"
              onClick={() =>
                handleViewDocument(
                  application._id,
                  documentType
                )
              }
            >
              Refresh Preview
            </button>
          </>
        )}
      </div>
    );
  };

  // Manually retry Cloudinary deletion
  const handleRetryCleanup = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to retry deleting this Cloudinary asset?"
    );

    if (!confirmed) return;

    try {
      setRetryingId(id);

      const response = await api.post(
        `/api/admin/cloudinary-cleanup/${id}/retry`
      );

      alert(
        response.data.message ||
          "Cloudinary asset deleted successfully!"
      );

      await fetchCloudinaryCleanup();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to retry Cloudinary deletion."
      );

      await fetchCloudinaryCleanup();
    } finally {
      setRetryingId(null);
    }
  };

  // Load dashboard data
  useEffect(() => {
    fetchPendingProperties();
    fetchSellerApplications();
    fetchCloudinaryCleanup();
  }, []);

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div>
          <h1>Prime Estate</h1>
          <p>Administrator Dashboard</p>
        </div>

        <LogoutButton />
      </header>

      <main className="admin-main">
        {/* Pending Property Verification */}
        <section className="admin-section">
          <h2>Pending Property Verification</h2>

          {loading && (
            <p>Loading pending properties...</p>
          )}

          {error && (
            <p className="admin-error">{error}</p>
          )}

          {!loading &&
            !error &&
            properties.length === 0 && (
              <p>No pending properties found.</p>
            )}

          <div className="admin-property-list">
            {properties.map((property) => (
              <div
                className="admin-property-card"
                key={property._id}
              >
                <h3>{property.title}</h3>

                {property.images?.length > 0 && (
                  <img
                    src={property.images[0].imageUrl}
                    alt={property.title}
                    className="admin-property-image"
                  />
                )}

                <p>Location: {property.location}</p>
                <p>Price: Rs. {property.price}</p>
                <p>Type: {property.propertyType}</p>
                <p>Status: {property.status}</p>

                <div className="admin-property-actions">
                  <button
                    type="button"
                    className="approve-button"
                    onClick={() =>
                      navigate(
                        `/admin/properties/review/${property._id}`
                      )
                    }
                  >
                    View Full Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Seller Application Management */}
        <section className="admin-section">
          <h2>Seller Application Management</h2>

          {applicationLoading && (
            <p>Loading seller applications...</p>
          )}

          {applicationError && (
            <p className="admin-error">
              {applicationError}
            </p>
          )}

          {!applicationLoading &&
            !applicationError &&
            applications.length === 0 && (
              <p>No pending seller applications found.</p>
            )}

          <div className="admin-application-list">
            {applications.map((application) => (
              <div
                className="admin-application-card"
                key={application._id}
              >
                <h3>
                  {application.user?.name ||
                    "Unknown Applicant"}
                </h3>

                <p>
                  <strong>Email:</strong>{" "}
                  {application.user?.email ||
                    "Not available"}
                </p>

                <p>
                  <strong>Phone:</strong>{" "}
                  {application.phone}
                </p>

                <p>
                  <strong>Address:</strong>{" "}
                  {application.address}
                </p>

                <p>
                  <strong>Reason:</strong>{" "}
                  {application.reason}
                </p>

                <div className="admin-verification-documents">
                  <h4>Verification Documents</h4>

                  <div className="admin-document-grid">
                    {renderVerificationDocument(
                      application,
                      "personalPhoto",
                      "Personal Photograph"
                    )}

                    {renderVerificationDocument(
                      application,
                      "citizenshipFront",
                      "Citizenship - Front"
                    )}

                    {renderVerificationDocument(
                      application,
                      "citizenshipBack",
                      "Citizenship - Back"
                    )}
                  </div>

                  <p className="admin-agreement-status">
                    <strong>Seller Agreement:</strong>{" "}
                    {application.agreementAccepted
                      ? "Accepted"
                      : "Not Accepted"}
                  </p>

                  <p>
                    <strong>Agreement Version:</strong>{" "}
                    {application.agreementVersion || "Not available"}
                  </p>

                  <p>
                    <strong>Accepted On:</strong>{" "}
                    {application.agreementAcceptedAt
                      ? new Date(
                          application.agreementAcceptedAt
                        ).toLocaleString()
                      : "Not available"}
                  </p>
                </div>

                <p>
                  <strong>Application Date:</strong>{" "}
                  {application.createdAt
                    ? new Date(
                        application.createdAt
                      ).toLocaleDateString()
                    : "Not available"}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  {application.status}
                </p>

                <div className="admin-application-actions">
                  <button
                    type="button"
                    className="approve-button"
                    onClick={() =>
                      handleApplicationReview(
                        application._id,
                        "approved"
                      )
                    }
                  >
                    Approve Seller
                  </button>

                  <button
                    type="button"
                    className="reject-button"
                    onClick={() =>
                      handleApplicationReview(
                        application._id,
                        "rejected"
                      )
                    }
                  >
                    Reject Application
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cloudinary Cleanup Management */}
        <section className="admin-section">
          <h2>Cloudinary Cleanup Management</h2>

          <p>
            Manage Cloudinary assets that could not be
            automatically deleted after multiple attempts.
          </p>

          {cleanupLoading && (
            <p>Loading Cloudinary cleanup records...</p>
          )}

          {cleanupError && (
            <p className="admin-error">
              {cleanupError}
            </p>
          )}

          {!cleanupLoading &&
            !cleanupError &&
            cleanupRecords.length === 0 && (
              <p>
                No Cloudinary assets require manual review.
              </p>
            )}

          {!cleanupLoading &&
            cleanupRecords.length > 0 && (
              <div className="admin-cleanup-list">
                {cleanupRecords.map((record) => {
                  const resourceType =
                    record.imageUrl?.includes("/raw/")
                      ? "Raw document"
                      : "Image";

                  return (
                    <div
                      className="admin-cleanup-card"
                      key={record._id}
                    >
                      <h3>Cloudinary Asset</h3>

                      {resourceType === "Image" &&
                        record.imageUrl && (
                          <img
                            src={record.imageUrl}
                            alt="Cloudinary asset"
                            className="admin-cleanup-image"
                          />
                        )}

                      <p>
                        <strong>Public ID:</strong>{" "}
                        {record.publicId}
                      </p>

                      <p>
                        <strong>Resource Type:</strong>{" "}
                        {resourceType}
                      </p>

                      <p>
                        <strong>Property ID:</strong>{" "}
                        {record.propertyId ||
                          "Not associated"}
                      </p>

                      <p>
                        <strong>Attempts:</strong>{" "}
                        {record.attempts}
                      </p>

                      <p>
                        <strong>Status:</strong>{" "}
                        {record.status}
                      </p>

                      <p>
                        <strong>Last Error:</strong>{" "}
                        {record.lastError ||
                          "No error details"}
                      </p>

                      <p>
                        <strong>Last Updated:</strong>{" "}
                        {record.updatedAt
                          ? new Date(
                              record.updatedAt
                            ).toLocaleString()
                          : "Not available"}
                      </p>

                      <button
                        type="button"
                        className="approve-button"
                        disabled={retryingId !== null}
                        onClick={() =>
                          handleRetryCleanup(record._id)
                        }
                      >
                        {retryingId === record._id
                          ? "Retrying..."
                          : "Retry Deletion"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
