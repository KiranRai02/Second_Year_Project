import { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import "./SellerApplication.css";

const REASON_MIN = 20;
const REASON_MAX = 500;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const documentTypes = [...imageTypes, "application/pdf"];

const validators = {
  phone: (value) => {
    const v = value.trim();
    if (!v) return "Contact number is required.";
    if (!/^\+?[\d\s\-()]+$/.test(v))
      return "Use only digits, spaces, dashes, brackets or a leading +.";
    const digits = v.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15)
      return "Enter a valid number (7 to 15 digits).";
    return "";
  },

  address: (value) => {
    const v = value.trim();
    if (!v) return "Address is required.";
    if (v.length < 5) return "Please enter your full address.";
    if (v.length > 200) return "Address is too long (max 200 characters).";
    return "";
  },

  reason: (value) => {
    const v = value.trim();
    if (!v) return "Please tell us why you want to become a seller.";
    if (v.length < REASON_MIN)
      return `Please write at least ${REASON_MIN} characters (${v.length}/${REASON_MIN}).`;
    if (v.length > REASON_MAX)
      return `Please keep it under ${REASON_MAX} characters.`;
    return "";
  },
};

const FIELD_ORDER = ["phone", "address", "reason"];

const DOCUMENT_FIELDS = [
  {
    name: "personalPhoto",
    label: "Personal photograph",
    hint: "Clear, front-facing photo. JPEG, PNG or WEBP",
    accept: "image/jpeg,image/png,image/webp",
  },
  {
    name: "citizenshipFront",
    label: "Citizenship certificate, front",
    hint: "JPEG, PNG, WEBP or PDF",
    accept: "image/jpeg,image/png,image/webp,application/pdf",
  },
  {
    name: "citizenshipBack",
    label: "Citizenship certificate, back",
    hint: "JPEG, PNG, WEBP or PDF",
    accept: "image/jpeg,image/png,image/webp,application/pdf",
  },
];

const formatSize = (bytes) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/* ---------- Small inline icons ---------- */
const CheckIcon = (props) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...props}
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const UploadIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 16V4" />
    <path d="m7 9 5-5 5 5" />
    <path d="M5 16v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2" />
  </svg>
);

const FileIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
  </svg>
);

const LockIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

function SellerApplication() {
  const navigate = useNavigate();
  const isMounted = useRef(true);
  const formRef = useRef(null);
  const fileInputs = useRef({});

  const [formData, setFormData] = useState({
    phone: "",
    address: "",
    reason: "",
  });

  const [documents, setDocuments] = useState({
    personalPhoto: null,
    citizenshipFront: null,
    citizenshipBack: null,
  });

  const [documentErrors, setDocumentErrors] = useState({});
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  // Image previews for selected files
  const previews = useMemo(() => {
    const result = {};
    Object.entries(documents).forEach(([key, file]) => {
      result[key] =
        file && file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : null;
    });
    return result;
  }, [documents]);

  useEffect(() => {
    return () => {
      Object.values(previews).forEach((url) => url && URL.revokeObjectURL(url));
    };
  }, [previews]);

  const errors = useMemo(() => {
    const result = {};

    FIELD_ORDER.forEach((field) => {
      const message = validators[field](formData[field]);
      if (message) result[field] = message;
    });

    return result;
  }, [formData]);

  const getFieldError = (field) =>
    (touched[field] && errors[field]) || serverErrors[field] || "";

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");

    if (serverErrors[name]) {
      setServerErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  // Validate and select documents
  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files?.[0];

    setError("");
    setDocumentErrors((prev) => ({ ...prev, [name]: "" }));

    if (!file) {
      setDocuments((prev) => ({ ...prev, [name]: null }));
      return;
    }

    const allowedTypes =
      name === "personalPhoto" ? imageTypes : documentTypes;

    if (!allowedTypes.includes(file.type)) {
      setDocuments((prev) => ({ ...prev, [name]: null }));
      setDocumentErrors((prev) => ({
        ...prev,
        [name]:
          name === "personalPhoto"
            ? "Personal photograph must be JPEG, PNG or WEBP."
            : "Document must be JPEG, PNG, WEBP or PDF.",
      }));
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setDocuments((prev) => ({ ...prev, [name]: null }));
      setDocumentErrors((prev) => ({
        ...prev,
        [name]: "File size must not exceed 5 MB.",
      }));
      e.target.value = "";
      return;
    }

    setDocuments((prev) => ({ ...prev, [name]: file }));
  };

  const removeFile = (name) => {
    setDocuments((prev) => ({ ...prev, [name]: null }));
    setDocumentErrors((prev) => ({ ...prev, [name]: "" }));
    if (fileInputs.current[name]) fileInputs.current[name].value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    setTouched({
      phone: true,
      address: true,
      reason: true,
    });

    const firstInvalid = FIELD_ORDER.find((field) => errors[field]);

    if (firstInvalid) {
      setError("Please fix the highlighted fields and try again.");
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    // Validate required documents
    const missingDocuments = {};

    if (!documents.personalPhoto)
      missingDocuments.personalPhoto = "Personal photograph is required.";

    if (!documents.citizenshipFront)
      missingDocuments.citizenshipFront = "Citizenship front is required.";

    if (!documents.citizenshipBack)
      missingDocuments.citizenshipBack = "Citizenship back is required.";

    if (Object.keys(missingDocuments).length > 0) {
      setDocumentErrors((prev) => ({ ...prev, ...missingDocuments }));
      setError("Please upload all three verification documents.");
      return;
    }

    if (!agreementAccepted) {
      setError("You must accept the seller agreement to continue.");
      return;
    }

    // Build multipart/form-data
    const payload = new FormData();

    payload.append("phone", formData.phone.trim());
    payload.append("address", formData.address.trim());
    payload.append("reason", formData.reason.trim());

    payload.append("personalPhoto", documents.personalPhoto);
    payload.append("citizenshipFront", documents.citizenshipFront);
    payload.append("citizenshipBack", documents.citizenshipBack);

    payload.append("agreementAccepted", "true");

    try {
      setLoading(true);

      const response = await api.post("/api/seller-applications", payload);

      if (!isMounted.current) return;

      setSuccess(
        response.data?.message || "Seller application submitted successfully!"
      );

      setFormData({
        phone: "",
        address: "",
        reason: "",
      });

      setDocuments({
        personalPhoto: null,
        citizenshipFront: null,
        citizenshipBack: null,
      });

      setAgreementAccepted(false);
      setTouched({});
      setServerErrors({});
      setDocumentErrors({});

      formRef.current?.reset();
    } catch (err) {
      if (!isMounted.current) return;

      const status = err.response?.status;
      const data = err.response?.data;

      if (status === 401) {
        navigate("/login");
        return;
      }

      if (status === 422 && data?.errors && typeof data.errors === "object") {
        const mapped = {};

        Object.entries(data.errors).forEach(([field, msg]) => {
          mapped[field] = Array.isArray(msg) ? msg[0] : String(msg);
        });

        setServerErrors(mapped);
        setError(data.message || "Please check the highlighted fields.");
        return;
      }

      if (!err.response) {
        setError("Network error. Please check your connection and try again.");
        return;
      }

      setError(data?.message || "Failed to submit seller application.");
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  const reasonLength = formData.reason.trim().length;

  // Reusable document upload tile
  const renderFileField = ({ name, label, hint, accept }) => {
    const file = documents[name];
    const preview = previews[name];
    const fieldError = documentErrors[name];

    return (
      <div
        key={name}
        className={`sa-upload ${file ? "has-file" : ""} ${
          fieldError ? "has-error" : ""
        }`}
      >
        <span className="sa-upload-label" id={`${name}-label`}>
          {label}
        </span>

        <div className="sa-upload-box">
          <input
            ref={(el) => (fileInputs.current[name] = el)}
            type="file"
            id={name}
            name={name}
            accept={accept}
            onChange={handleFileChange}
            disabled={loading}
            aria-labelledby={`${name}-label`}
            aria-invalid={!!fieldError}
            className="sa-upload-input"
          />

          {file ? (
            <div className="sa-upload-file">
              <div className="sa-upload-thumb">
                {preview ? (
                  <img src={preview} alt="" />
                ) : (
                  <FileIcon />
                )}
              </div>

              <div className="sa-upload-info">
                <span className="sa-upload-name">{file.name}</span>
                <span className="sa-upload-size">{formatSize(file.size)}</span>
              </div>

              <button
                type="button"
                className="sa-upload-remove"
                onClick={() => removeFile(name)}
                disabled={loading}
                aria-label={`Remove ${label}`}
              >
                Remove
              </button>
            </div>
          ) : (
            <label htmlFor={name} className="sa-upload-empty">
              <span className="sa-upload-icon">
                <UploadIcon />
              </span>
              <span className="sa-upload-text">
                <strong>Choose a file</strong>
                <small>{hint} </small>
              </span>
            </label>
          )}
        </div>

        {fieldError && (
          <span className="sa-field-error" role="alert">
            {fieldError}
          </span>
        )}
      </div>
    );
  };

  // Success view
  if (success) {
    return (
      <div className="sa-page sa-page-center">
        <div className="sa-success-card" role="status">
          <div className="sa-success-icon" aria-hidden="true">
            <CheckIcon width="30" height="30" />
          </div>

          <h1>Application submitted</h1>
          <p className="sa-success-message">{success}</p>

          <ul className="sa-next-list">
            <li>
              <strong>We review your documents</strong>
              <span>This usually takes a short while.</span>
            </li>
            <li>
              <strong>You get a decision</strong>
              <span>We will notify you once your application is reviewed.</span>
            </li>
            <li>
              <strong>You start listing</strong>
              <span>Approved sellers can add properties right away.</span>
            </li>
          </ul>

          <button
            type="button"
            className="sa-btn sa-btn-primary"
            onClick={() => navigate("/")}
          >
            Back to home
          </button>
        </div>
      </div>
    );
  }

  // Form view
  return (
    <div className="sa-page">
      <div className="sa-shell">
        {/* Left information panel */}
        <aside className="sa-aside">
          <div className="sa-aside-inner">
            <span className="sa-brand">Prime Estate</span>

            <h2>Sell on Prime Estate</h2>

            <p className="sa-aside-lead">
              List your properties in front of buyers and renters, and manage
              every enquiry from one place.
            </p>

            <ul className="sa-benefits">
              <li>List unlimited properties</li>
              <li>Manage listings from one dashboard</li>
              <li>Hear directly from interested buyers</li>
              <li>Fast review and approval</li>
            </ul>

            <div className="sa-prepare">
              <h3>Have these ready</h3>
              <ul>
                <li>A recent personal photograph</li>
                <li>Citizenship certificate, front and back</li>
                <li>Your contact number and address</li>
              </ul>
            </div>
          </div>
        </aside>

        {/* Right form panel */}
        <section className="sa-main">
          <header className="sa-header">
            <h1>Become a seller</h1>
            <p className="sa-subtitle">
              Tell us about yourself and upload your verification documents.
              We review every application before activating a seller account.
            </p>
          </header>

          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            {/* Contact details */}
            <fieldset className="sa-section">
              <legend>Contact details</legend>

              <div className="sa-row">
                <div
                  className={`sa-group ${
                    getFieldError("phone") ? "has-error" : ""
                  }`}
                >
                  <label htmlFor="phone">Contact number</label>

                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    placeholder="+977 98XXXXXXXX"
                    autoComplete="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={loading}
                    aria-invalid={!!getFieldError("phone")}
                  />

                  {getFieldError("phone") && (
                    <span className="sa-field-error" role="alert">
                      {getFieldError("phone")}
                    </span>
                  )}
                </div>

                <div
                  className={`sa-group ${
                    getFieldError("address") ? "has-error" : ""
                  }`}
                >
                  <label htmlFor="address">Address</label>

                  <input
                    type="text"
                    id="address"
                    name="address"
                    placeholder="Street, city, district"
                    autoComplete="street-address"
                    value={formData.address}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={loading}
                    maxLength={200}
                    aria-invalid={!!getFieldError("address")}
                  />

                  {getFieldError("address") && (
                    <span className="sa-field-error" role="alert">
                      {getFieldError("address")}
                    </span>
                  )}
                </div>
              </div>
            </fieldset>

            {/* About you */}
            <fieldset className="sa-section">
              <legend>About you</legend>

              <div
                className={`sa-group ${
                  getFieldError("reason") ? "has-error" : ""
                }`}
              >
                <label htmlFor="reason">Why do you want to become a seller?</label>

                <textarea
                  id="reason"
                  name="reason"
                  rows="5"
                  placeholder="Describe your experience and the kind of properties you plan to list."
                  value={formData.reason}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={loading}
                  maxLength={REASON_MAX}
                  aria-invalid={!!getFieldError("reason")}
                />

                <div className="sa-meta">
                  {getFieldError("reason") ? (
                    <span className="sa-field-error" role="alert">
                      {getFieldError("reason")}
                    </span>
                  ) : (
                    <span className="sa-help">
                      At least {REASON_MIN} characters.
                    </span>
                  )}

                  <span
                    className={`sa-counter ${
                      reasonLength > REASON_MAX ? "over" : ""
                    }`}
                  >
                    {reasonLength}/{REASON_MAX}
                  </span>
                </div>
              </div>
            </fieldset>

            {/* Verification documents */}
            <fieldset className="sa-section">
              <legend>Identity verification</legend>

              <p className="sa-section-note">
                <LockIcon />
                <span>
                  Your documents are kept private and only authorized
                  administrators can view them.
                </span>
              </p>

              <div className="sa-uploads">
                {DOCUMENT_FIELDS.map(renderFileField)}
              </div>
            </fieldset>

            {/* Seller agreement */}
            <div className="sa-agreement">
              <label className="sa-agreement-label">
                <input
                  type="checkbox"
                  checked={agreementAccepted}
                  onChange={(e) => {
                    setAgreementAccepted(e.target.checked);
                    setError("");
                  }}
                  disabled={loading}
                />

                <span>
                  I confirm that the information and documents I provided are
                  accurate, and I agree to the Prime Estate Seller Agreement.
                </span>
              </label>
            </div>

            {/* General error */}
            {error && (
              <div className="sa-alert sa-alert-error" role="alert">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="sa-actions">
              <button
                type="button"
                className="sa-btn sa-btn-secondary"
                onClick={() => navigate(-1)}
                disabled={loading}
              >
                Go back
              </button>

              <button
                type="submit"
                className="sa-btn sa-btn-primary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="sa-spinner" aria-hidden="true" />
                    Submitting…
                  </>
                ) : (
                  "Submit application"
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default SellerApplication;