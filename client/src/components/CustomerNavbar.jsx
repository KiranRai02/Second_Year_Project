
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import LogoutButton from "./LogoutButton";
import "./CustomerNavbar.css";
import logo from "../assets/logo.png";

function CustomerNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  // Read user from either storage
  const storedUser =
    localStorage.getItem("user") ||
    sessionStorage.getItem("user");

  const user = storedUser ? JSON.parse(storedUser) : null;

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="customer-navbar">
      <Link to="/" className="navbar-logo" onClick={closeMenu}>
        <img
          src={logo}
          alt="Prime Estate Logo"
          className="navbar-logo-image"
        />
        <span>Prime Estate</span>
      </Link>

      <button
        className="navbar-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        ☰
      </button>

      <div className={`navbar-links ${menuOpen ? "active" : ""}`}>
        <NavLink to="/" onClick={closeMenu}>
          Home
        </NavLink>

        <NavLink to="/properties" onClick={closeMenu}>
          Properties
        </NavLink>

        {user?.role === "customer" && (
          <>
            <NavLink to="/customer-dashboard" onClick={closeMenu}>
              Dashboard
            </NavLink>

            <NavLink to="/seller-application" onClick={closeMenu}>
              Become a Seller
            </NavLink>
          </>
        )}

        {user?.role === "customer" && <LogoutButton />}
      </div>
    </nav>
  );
}

export default CustomerNavbar;
