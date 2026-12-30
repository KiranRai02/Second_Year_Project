import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import logo from "../assets/logo.png";
import "./Navbar.css";
import api from "../api/axios";

const PUBLIC_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/properties", label: "Properties", end: true },
  { to: "/about", label: "About Us", end: true },
];

const ROLE_LINKS = {
  customer: [
    { to: "/customer-dashboard", label: "Dashboard" },
    { to: "/seller-application", label: "Become a seller" },
  ],
  seller: [
    { to: "/seller-dashboard", label: "Dashboard" },
    { to: "/properties/add", label: "Add property" },
  ],
  admin: [{ to: "/admin-dashboard", label: "Dashboard" }],
};

const readSession = () => {
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");

  const storedUser =
    localStorage.getItem("user") || sessionStorage.getItem("user");

  let user = null;

  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    user = null;
  }

  return { token, user };
};

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  const { token, user } = useMemo(readSession, [location.pathname]);
  const [profileUser, setProfileUser] = useState(user);

  useEffect(() => {
    if (!token || !user?.role) {
      setProfileUser(null);
      return;
    }

    let cancelled = false;

    const fetchLatestProfile = async () => {
      try {
        const response = await api.get("/api/profile");

        if (cancelled || !response.data?.profile) return;

        const updatedUser = {
          ...user,
          ...response.data.profile,
        };

        setProfileUser(updatedUser);

        const storage = localStorage.getItem("token")
          ? localStorage
          : sessionStorage;

        storage.setItem("user", JSON.stringify(updatedUser));
      } catch (error) {
        console.error("Failed to fetch navbar profile:", error);
      }
    };

    fetchLatestProfile();

    return () => {
      cancelled = true;
    };
  }, [token, user]);

  const isLoggedIn = Boolean(token && user?.role);
  const role = user?.role;

  const displayName =
    profileUser?.name ||
    profileUser?.fullName ||
    profileUser?.email ||
    "Account";

  const initial = displayName.trim().charAt(0).toUpperCase();

  const profileImage =
    profileUser?.profileImage?.imageUrl || profileUser?.profileImage || "";

  const links = [
    ...PUBLIC_LINKS,
    ...(isLoggedIn ? ROLE_LINKS[role] || [] : []),
  ];

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const handleLogout = () => {
    ["token", "user"].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    closeMenu();
    navigate("/login", { replace: true });
  };

  return (
    <header className="pe-nav">
      <nav className="pe-nav-container" aria-label="Main navigation">
        <Link to="/" className="pe-nav-logo" onClick={closeMenu}>
          <img src={logo} alt="" width="36" height="36" />
          <span>Prime Estate</span>
        </Link>

        <button
          type="button"
          className={`pe-nav-toggle ${menuOpen ? "is-open" : ""}`}
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="pe-nav-menu"
        >
          <span />
          <span />
          <span />
        </button>

        <div
          id="pe-nav-menu"
          className={`pe-nav-menu ${menuOpen ? "active" : ""}`}
        >
          <ul className="pe-nav-links">
            {links.map(({ to, label, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} onClick={closeMenu}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="pe-nav-actions">
            {!isLoggedIn ? (
              <>
                <Link
                  to="/login"
                  className="pe-nav-btn pe-nav-btn-ghost"
                  onClick={closeMenu}
                >
                  Log in
                </Link>

                <Link
                  to="/signup"
                  className="pe-nav-btn pe-nav-btn-primary"
                  onClick={closeMenu}
                >
                  Sign up
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/profile"
                  className="pe-nav-user"
                  title="View profile"
                  onClick={closeMenu}
                >
                  <span className="pe-nav-avatar" aria-hidden="true">
                    {profileImage ? <img src={profileImage} alt="" /> : initial}
                  </span>

                  <span className="pe-nav-user-meta">
                    <span className="pe-nav-user-name">{displayName}</span>

                    <span className="pe-nav-user-role">{role}</span>
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="pe-nav-btn pe-nav-btn-outline"
                >
                  Log out
                </button>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
