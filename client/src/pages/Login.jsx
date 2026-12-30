import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import logo from "../assets/logo.png";
import login from "../assets/login.jpg";
import "./Login.css";

// Real property photos from Pexels (free to use). For production, download
// them into src/assets and import them instead of hotlinking.
const px = (id, w) =>
  login
  // `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

const HERO_IMAGE = px(1396132, 1600); // modern home lit up at dusk

const CATEGORIES = [
  { label: "Houses", image: px(106399, 500), alt: "Two-story house with lit windows at dusk" },
  { label: "Apartments", image: px(13458422, 500), alt: "Apartment building at golden hour" },
  { label: "Family homes", image: px(209296, 500), alt: "Suburban family home with a large lawn" },
];

// Where each role goes after login
const DASHBOARDS = {
  customer: "/customer-dashboard",
  seller: "/seller-dashboard",
  admin: "/admin-dashboard",
};

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/auth/login", { email, password });

      // Clear old login data, then save the new one
      ["token", "user"].forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });

      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem("token", data.jwtToken);
      storage.setItem(
        "user",
        JSON.stringify({ name: data.name, email: data.email, role: data.role }),
      );

      navigate(DASHBOARDS[data.role] || "/");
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
    <div className="login-page">
      {/* Left: property photo */}
      <aside className="login-hero">
        <img className="hero-photo" src={HERO_IMAGE} alt="" fetchPriority="high" />

        <Link to="/" className="login-logo">
          <img src={logo} alt="" />
          <span>Prime Estate</span>
        </Link>

        <div className="login-hero-text">
          <h2>Find the place that feels like home.</h2>
          <p>
            Browse verified homes, apartments and land, and talk to sellers
            directly.
          </p>
        </div>

        {/* Property types, each with a real photo */}
        <ul className="hero-categories">
          {CATEGORIES.map((c) => (
            <li key={c.label}>
              <img src={c.image} alt={c.alt} loading="lazy" />
              <span>{c.label}</span>
            </li>
          ))}
        </ul>
      </aside>

      {/* Right: form */}
      <main className="login-panel">
        <div className="login-box">
          <h1>Welcome back</h1>
          <p className="login-subtitle">
            Log in to see your saved homes and messages.
          </p>

          <form onSubmit={handleLogin}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={100}
                required
              />
              <button
                type="button"
                className="show-password"
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <div className="login-options">
              <label className="remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <p className="login-error" role="alert">
              {error}
            </p>

            <button type="submit" className="login-button" disabled={loading}>
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="login-switch">
            New to Prime Estate? <Link to="/signup">Create an account</Link>
          </p>
        </div>

        <p className="login-footer">© 2026 Prime Estate. All rights reserved.</p>
      </main>
    </div>
  );
}

export default Login;