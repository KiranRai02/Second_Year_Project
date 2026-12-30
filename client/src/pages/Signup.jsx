import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import logo from "../assets/logo.png";
import "./Signup.css";

// Same real property photos as the Login page (Pexels, free to use).
// For production, download them into src/assets and import them instead.
const px = (id, w) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

const HERO_IMAGE = px(1396132, 1600);

const CATEGORIES = [
  { label: "Houses", image: px(106399, 500), alt: "Two-story house with lit windows at dusk" },
  { label: "Apartments", image: px(13458422, 500), alt: "Apartment building at golden hour" },
  { label: "Family homes", image: px(209296, 500), alt: "Suburban family home with a large lawn" },
];

function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await api.post("/auth/signup", { name, email, password });

      alert("Account created successfully! Please log in.");

      navigate("/login");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to connect to the server. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      {/* Left: property photo */}
      <aside className="signup-hero">
        <img className="signup-hero-photo" src={HERO_IMAGE} alt="" fetchPriority="high" />

        <Link to="/" className="signup-logo">
          <img src={logo} alt="" />
          <span>Prime Estate</span>
        </Link>

        <div className="signup-hero-text">
          <h2>Your next address is waiting.</h2>
          <p>
            Create a free account to save homes, compare properties and talk to
            sellers directly.
          </p>
        </div>

        <ul className="signup-categories">
          {CATEGORIES.map((c) => (
            <li key={c.label}>
              <img src={c.image} alt={c.alt} loading="lazy" />
              <span>{c.label}</span>
            </li>
          ))}
        </ul>
      </aside>

      {/* Right: signup form */}
      <main className="signup-panel">
        <div className="signup-box">
          <h1>Create account</h1>
          <p className="signup-subtitle">
            It takes less than a minute to get started.
          </p>

          <form onSubmit={handleSignup}>
            <label htmlFor="signup-name">Full name</label>
            <input
              id="signup-name"
              type="text"
              placeholder="Enter your full name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />

            <label htmlFor="signup-email">Email address</label>
            <input
              id="signup-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="signup-password">Password</label>
            <div className="signup-password-wrapper">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                maxLength={100}
                required
              />
              <button
                type="button"
                className="signup-show-password"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <label htmlFor="signup-confirm-password">Confirm password</label>
            <div className="signup-password-wrapper">
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                maxLength={100}
                required
              />
              <button
                type="button"
                className="signup-show-password"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>

            <p className="signup-error" role="alert">
              {error}
            </p>

            <button type="submit" className="signup-button" disabled={loading}>
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="signup-login-link">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>

        <p className="signup-footer">© 2026 Prime Estate. All rights reserved.</p>
      </main>
    </div>
  );
}

export default Signup;