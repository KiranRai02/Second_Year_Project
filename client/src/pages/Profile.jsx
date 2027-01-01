import { useEffect, useRef, useState } from "react";
import api from "../api/axios";
import "./Profile.css";

/* ---------- Small inline icon set (no extra dependencies) ---------- */
const Icon = ({ children, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

const UserIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </Icon>
);
const MailIcon = (p) => (
  <Icon {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m4 7 8 6 8-6" />
  </Icon>
);
const PhoneIcon = (p) => (
  <Icon {...p}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
  </Icon>
);
const LockIcon = (p) => (
  <Icon {...p}>
    <rect x="4" y="10" width="16" height="11" rx="3" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </Icon>
);
const CameraIcon = (p) => (
  <Icon {...p}>
    <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1Z" />
    <circle cx="12" cy="13" r="3.5" />
  </Icon>
);
const EyeIcon = (p) => (
  <Icon {...p}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
const EyeOffIcon = (p) => (
  <Icon {...p}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4-.9" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Icon>
);
const CalendarIcon = (p) => (
  <Icon {...p}>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Icon>
);
const BadgeIcon = (p) => (
  <Icon {...p}>
    <path d="M12 3 4 6v6c0 4.5 3.3 7.6 8 9 4.7-1.4 8-4.5 8-9V6l-8-3Z" />
    <path d="m9 12 2 2 4-4" />
  </Icon>
);
const CheckIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12 3 3 5-6" />
  </Icon>
);
const AlertIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v6M12 16.5v.5" />
  </Icon>
);

/* ---------- Password strength (visual aid only) ---------- */
const getStrength = (value) => {
  if (!value) return { score: 0, label: "" };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  const labels = ["Weak", "Fair", "Good", "Strong", "Excellent"];
  return { score, label: labels[score] };
};

function Alert({ type, children }) {
  return (
    <div
      className={`pf-alert pf-alert-${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      <span className="pf-alert-icon">
        {type === "error" ? <AlertIcon size={18} /> : <CheckIcon size={18} />}
      </span>
      <div>{children}</div>
    </div>
  );
}

function Profile() {
  const fileInputRef = useRef(null);
  const pageRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [activeSection, setActiveSection] = useState("pf-details");

  // Password visibility
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password form
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // Profile form
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });

  // Profile photo
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  // Loading states
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Messages
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [photoSuccess, setPhotoSuccess] = useState("");

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/api/profile");

        if (response.data.success) {
          const user = response.data.profile;

          setProfile(user);

          setFormData({
            name: user.name || "",
            email: user.email || "",
            phone: user.phone || "",
          });
        }
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load your profile.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Release preview URLs
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Section highlighting in the nav + gentle reveal on scroll
  useEffect(() => {
    if (loading || !profile || !pageRef.current) return undefined;

    const root = pageRef.current;
    root.classList.add("pf-ready");

    const sections = root.querySelectorAll("[data-spy]");
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    sections.forEach((el) => spy.observe(el));

    const reveal = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 },
    );
    root.querySelectorAll(".pf-reveal").forEach((el) => reveal.observe(el));

    return () => {
      spy.disconnect();
      reveal.disconnect();
    };
  }, [loading, profile]);

  // Smooth scroll to a section
  const goToSection = (id) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  // Profile input changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Password input changes
  const handlePasswordInputChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });

    setPasswordError("");
    setPasswordSuccess("");
  };

  // Select profile image
  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];

    setPhotoError("");
    setPhotoSuccess("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setPhotoError("Only JPEG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Cancel selected image
  const cancelImageSelection = () => {
    setSelectedImage(null);
    setImagePreview("");
    setPhotoError("");
    setPhotoSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Upload profile photo
  const handlePhotoUpload = async () => {
    if (!selectedImage) return;

    setUploadingPhoto(true);
    setPhotoError("");
    setPhotoSuccess("");

    try {
      const data = new FormData();
      data.append("profileImage", selectedImage);

      const response = await api.post("/api/profile/photo", data);

      if (response.data.success) {
        const updatedProfile = response.data.profile;

        setProfile(updatedProfile);

        const storage = localStorage.getItem("token")
          ? localStorage
          : sessionStorage;

        const storedUser = JSON.parse(storage.getItem("user") || "{}");

        storage.setItem(
          "user",
          JSON.stringify({
            ...storedUser,
            name: updatedProfile.name,
            email: updatedProfile.email,
            profileImage: updatedProfile.profileImage,
          }),
        );

        setSelectedImage(null);
        setImagePreview("");

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        setPhotoSuccess("Profile photo updated successfully.");
      }
    } catch (err) {
      setPhotoError(
        err.response?.data?.message || "Unable to upload profile photo.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Cancel profile changes
  const handleCancel = () => {
    setFormData({
      name: profile.name || "",
      email: profile.email || "",
      phone: profile.phone || "",
    });

    setError("");
    setSuccess("");
  };

  // Update profile
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      // Email is intentionally excluded because it is read-only.
      const response = await api.put("/api/profile", {
        name: formData.name,
        phone: formData.phone,
      });

      if (response.data.success) {
        const updatedProfile = response.data.profile;

        setProfile(updatedProfile);

        setFormData({
          name: updatedProfile.name || "",
          email: updatedProfile.email || "",
          phone: updatedProfile.phone || "",
        });

        const storage = localStorage.getItem("token")
          ? localStorage
          : sessionStorage;

        const storedUser = JSON.parse(storage.getItem("user") || "{}");

        storage.setItem(
          "user",
          JSON.stringify({
            ...storedUser,
            name: updatedProfile.name,
            email: updatedProfile.email,
          }),
        );

        setSuccess("Profile updated successfully.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Reset password form
  const resetPasswordForm = () => {
    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });

    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);

    setPasswordError("");
    setPasswordSuccess("");
  };

  // Change password
  const handlePasswordChange = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword.length > 100) {
      setPasswordError("New password cannot exceed 100 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    setChangingPassword(true);

    try {
      const response = await api.put("/api/profile/password", {
        currentPassword,
        newPassword,
      });

      if (response.data.success) {
        setPasswordSuccess(
          response.data.message ||
            "Password changed successfully. Please log in again.",
        );

        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });

        setShowCurrentPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
      }
    } catch (err) {
      setPasswordError(
        err.response?.data?.message || "Unable to change your password.",
      );
    } finally {
      setChangingPassword(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <main className="pf-page" aria-busy="true">
        <div className="pf-skeleton-hero" />
        <div className="pf-skeleton-body">
          <div className="pf-skeleton-card" />
          <div className="pf-skeleton-card" />
        </div>
        <p className="pf-sr-only" role="status">
          Loading profile...
        </p>
      </main>
    );
  }

  if (!profile) {
    return (
      <div className="pf-load-error" role="alert">
        <AlertIcon size={28} />
        <p>{error || "Unable to load profile."}</p>
      </div>
    );
  }

  const initial = (profile.name || "U").charAt(0).toUpperCase();
  const avatarSrc = imagePreview || profile.profileImage || "";
  const strength = getStrength(passwordData.newPassword);
  const memberSince = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const passwordFields = [
    {
      id: "current-password",
      name: "currentPassword",
      label: "Current Password",
      placeholder: "Enter current password",
      autoComplete: "current-password",
      show: showCurrentPassword,
      toggle: () => setShowCurrentPassword(!showCurrentPassword),
      showLabel: "Show current password",
      hideLabel: "Hide current password",
    },
    {
      id: "new-password",
      name: "newPassword",
      label: "New Password",
      placeholder: "Enter new password",
      autoComplete: "new-password",
      show: showNewPassword,
      toggle: () => setShowNewPassword(!showNewPassword),
      showLabel: "Show new password",
      hideLabel: "Hide new password",
      limits: true,
    },
    {
      id: "confirm-password",
      name: "confirmPassword",
      label: "Confirm New Password",
      placeholder: "Confirm new password",
      autoComplete: "new-password",
      show: showConfirmPassword,
      toggle: () => setShowConfirmPassword(!showConfirmPassword),
      showLabel: "Show confirmation password",
      hideLabel: "Hide confirmation password",
    },
  ];

  return (
    <main className="pf-page" ref={pageRef}>
      {/* ================= HERO ================= */}
      <header className="pf-hero">
        <div className="pf-hero-bg" aria-hidden="true">
          <span className="pf-orb pf-orb-a" />
          <span className="pf-orb pf-orb-b" />
          <svg
            className="pf-skyline"
            viewBox="0 0 1200 260"
            preserveAspectRatio="xMidYMax slice"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          >
            <path d="M0 259H1200" />
            <path d="M40 259V170h70v89M60 190h30M60 212h30M60 234h30" />
            <path d="M140 259V110h90v149M160 135h50M160 160h50M160 185h50M160 210h50" />
            <path d="M260 259V150h60v109M260 150l30-34 30 34" />
            <path d="M360 259V60l70 28v171M380 100h30M380 126h30M380 152h30M380 178h30M380 204h30" />
            <path d="M470 259V135h110v124M490 160h20M530 160h30M490 190h20M530 190h30M490 220h20M530 220h30" />
            <path d="M620 259V40h80v219M640 70h40M640 98h40M640 126h40M640 154h40M640 182h40M640 210h40M660 40V14" />
            <path d="M740 259V120h70v139M740 120l35-30 35 30" />
            <path d="M850 259V80h100v179M870 110h60M870 138h60M870 166h60M870 194h60" />
            <path d="M990 259V160h80v99M1010 185h40M1010 215h40" />
            <path d="M1100 259V120h70v139M1120 150h30M1120 180h30M1120 210h30" />
          </svg>
          <span className="pf-grain" />
        </div>

        <div className="pf-hero-inner">
          <div className="pf-avatar-wrap">
            <div className="pf-avatar">
              <div className="pf-avatar-ring" aria-hidden="true" />
              <div className="pf-avatar-face">
                {avatarSrc ? (
                  <img src={avatarSrc} alt="Profile" />
                ) : (
                  <span aria-hidden="true">{initial}</span>
                )}
              </div>
              <button
                type="button"
                className="pf-avatar-edit"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                aria-label={selectedImage ? "Choose another photo" : "Change photo"}
              >
                <CameraIcon size={18} />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              hidden
            />

            <div className="pf-photo">
              <button
                type="button"
                className="pf-btn pf-btn-glass pf-btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
              >
                <CameraIcon size={14} />
                {selectedImage ? "Choose Another Photo" : "Change Photo"}
              </button>

              {/* <p className="pf-photo-hint">JPEG, PNG or WEBP · Maximum 5 MB</p> */}

              {selectedImage && (
                <div className="pf-photo-actions">
                  <button
                    type="button"
                    className="pf-btn pf-btn-light pf-btn-sm"
                    onClick={handlePhotoUpload}
                    disabled={uploadingPhoto}
                  >
                    {uploadingPhoto ? "Uploading..." : "Upload Photo"}
                  </button>
                  <button
                    type="button"
                    className="pf-btn pf-btn-glass pf-btn-sm"
                    onClick={cancelImageSelection}
                    disabled={uploadingPhoto}
                  >
                    Cancel
                  </button>
                </div>
              )}

              {photoError && <Alert type="error">{photoError}</Alert>}
              {photoSuccess && <Alert type="success">{photoSuccess}</Alert>}
            </div>
          </div>

          <div className="pf-identity">
            <span className="pf-pill">My account</span>
            <h1 className="pf-title">My Profile</h1>
            <p className="pf-lead">
              Manage your personal information and account details.
            </p>

            <ul className="pf-facts">
              <li>
                <UserIcon size={16} />
                <span>{profile.name}</span>
              </li>
              <li>
                <MailIcon size={16} />
                <span>{profile.email}</span>
              </li>
              <li className="pf-fact-role">
                <BadgeIcon size={16} />
                <span>{profile.role}</span>
              </li>
              <li>
                <CalendarIcon size={16} />
                <span>Member since {memberSince}</span>
              </li>
            </ul>
          </div>
        </div>
      </header>

      {/* ================= SECTION NAV ================= */}
      <nav className="pf-nav-wrap" aria-label="Profile sections">
        <div className="pf-nav" data-active={activeSection}>
          <span className="pf-nav-indicator" aria-hidden="true" />
          <button
            type="button"
            className={activeSection === "pf-details" ? "is-active" : ""}
            aria-current={activeSection === "pf-details" ? "true" : undefined}
            onClick={() => goToSection("pf-details")}
          >
            <UserIcon size={16} />
            Personal Information
          </button>
          <button
            type="button"
            className={activeSection === "pf-security" ? "is-active" : ""}
            aria-current={activeSection === "pf-security" ? "true" : undefined}
            onClick={() => goToSection("pf-security")}
          >
            <LockIcon size={16} />
            Change Password
          </button>
        </div>
      </nav>

      {/* ================= CONTENT ================= */}
      <div className="pf-body">
        {/* ---- Personal information ---- */}
        <section
          id="pf-details"
          data-spy
          className="pf-section"
          aria-labelledby="pf-details-title"
        >
          <div className="pf-section-intro">
            <span className="pf-section-icon">
              <UserIcon size={22} />
            </span>
            <h2 id="pf-details-title">Personal Information</h2>
            <p>Update your personal details below.</p>
          </div>

          <div className="pf-card pf-reveal">
            {error && <Alert type="error">{error}</Alert>}
            {success && <Alert type="success">{success}</Alert>}

            <form onSubmit={handleSubmit}>
              <div className="pf-grid">
                <div className="pf-field pf-field-wide">
                  <label htmlFor="profile-name">Full Name</label>
                  <div className="pf-input">
                    <span className="pf-input-icon">
                      <UserIcon size={18} />
                    </span>
                    <input
                      id="profile-name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      minLength={3}
                      maxLength={100}
                      required
                    />
                  </div>
                </div>

                <div className="pf-field">
                  <label htmlFor="profile-email">
                    Email Address
                    <span className="pf-readonly-tag"> (Read-only)</span>
                  </label>
                  <div className="pf-input pf-input-readonly">
                    <span className="pf-input-icon">
                      <MailIcon size={18} />
                    </span>
                    <input
                      id="profile-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      readOnly
                      aria-readonly="true"
                      aria-describedby="profile-email-hint"
                      title="Email changes will be available after email verification is implemented."
                    />
                  </div>
                  <small id="profile-email-hint" className="pf-hint">
                    Email address cannot currently be changed.
                  </small>
                </div>

                <div className="pf-field">
                  <label htmlFor="profile-phone">Phone Number</label>
                  <div className="pf-input">
                    <span className="pf-input-icon">
                      <PhoneIcon size={18} />
                    </span>
                    <input
                      id="profile-phone"
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Enter your phone number"
                    />
                  </div>
                </div>
              </div>

              <div className="pf-actions">
                <button
                  type="button"
                  className="pf-btn pf-btn-ghost"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pf-btn pf-btn-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* ---- Change password ---- */}
        <section
          id="pf-security"
          data-spy
          className="pf-section"
          aria-labelledby="pf-security-title"
        >
          <div className="pf-section-intro">
            <span className="pf-section-icon">
              <LockIcon size={22} />
            </span>
            <h2 id="pf-security-title">Change Password</h2>
            <p>Update your password to keep your account secure.</p>
          </div>

          <div className="pf-card pf-reveal">
            {passwordError && <Alert type="error">{passwordError}</Alert>}

            {passwordSuccess && (
              <Alert type="success">
                {passwordSuccess}
                <p className="pf-alert-sub">
                  For security, please log out and sign in again using your new
                  password.
                </p>
              </Alert>
            )}

            <form onSubmit={handlePasswordChange}>
              <div className="pf-grid">
                {passwordFields.map((f) => (
                  <div
                    key={f.id}
                    className={`pf-field ${f.limits ? "" : "pf-field-wide"}`}
                  >
                    <label htmlFor={f.id}>{f.label}</label>

                    <div className="pf-input">
                      <span className="pf-input-icon">
                        <LockIcon size={18} />
                      </span>
                      <input
                        id={f.id}
                        type={f.show ? "text" : "password"}
                        name={f.name}
                        value={passwordData[f.name]}
                        onChange={handlePasswordInputChange}
                        placeholder={f.placeholder}
                        autoComplete={f.autoComplete}
                        {...(f.limits ? { minLength: 8, maxLength: 100 } : {})}
                        required
                      />
                      <button
                        type="button"
                        className="pf-eye"
                        onClick={f.toggle}
                        aria-label={f.show ? f.hideLabel : f.showLabel}
                        aria-pressed={f.show}
                      >
                        {f.show ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                      </button>
                    </div>

                    {f.limits && (
                      <>
                        <div
                          className="pf-meter"
                          data-score={strength.score}
                          aria-hidden="true"
                        >
                          <i />
                          <i />
                          <i />
                          <i />
                        </div>
                        <small className="pf-hint">
                          Use at least 8 characters.
                          {strength.label && (
                            <strong className="pf-meter-label">
                              {" "}
                              {strength.label}
                            </strong>
                          )}
                        </small>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <div className="pf-actions">
                <button
                  type="button"
                  className="pf-btn pf-btn-ghost"
                  onClick={resetPasswordForm}
                  disabled={changingPassword}
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="pf-btn pf-btn-primary"
                  disabled={changingPassword}
                >
                  {changingPassword ? "Changing Password..." : "Change Password"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Profile;