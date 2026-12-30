import { Link } from "react-router-dom";
import logo from "../assets/logo.png";
import "./Footer.css";

function Footer() {
  return (
    <footer className="pe-footer">
      {/* CALL TO ACTION */}
      <div className="pe-footer-cta">
        <div>
          <h2>Find a property that fits your life in Nepal.</h2>
          <p>Browse homes, apartments and land, or create a free account.</p>
        </div>
        <div className="pe-footer-buttons">
          <Link to="/properties" className="pe-btn pe-btn-gold">
            Explore properties
          </Link>
          <Link to="/signup" className="pe-btn pe-btn-outline">
            Create account
          </Link>
        </div>
      </div>

      {/* MAIN LINKS */}
      <div className="pe-footer-container">
        <div className="pe-footer-brand">
          <Link to="/" className="pe-footer-logo">
            <img src={logo} alt="Prime Estate logo" />
            <span>Prime Estate</span>
          </Link>
          <p>
            Discover homes, apartments and land across Nepal and connect
            with property owners with ease.
          </p>
        </div>

        <div className="pe-footer-column">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/properties">Explore Properties</Link>
          <Link to="/about">About Us</Link>
          <Link to="/login">Login</Link>
        </div>

        <div className="pe-footer-column">
          <h3>Property Types</h3>
          <Link to="/properties">Houses</Link>
          <Link to="/properties">Apartments</Link>
          <Link to="/properties">Land</Link>
          <Link to="/properties">Commercial</Link>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="pe-footer-bottom">
        <p>© {new Date().getFullYear()} Prime Estate. All rights reserved.</p>
        <p>Made for Nepal, Built for Better Living.</p>
      </div>
    </footer>
  );
}

export default Footer;