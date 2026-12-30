import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import heroImage from "../assets/home-hero.jpg";
import "./Home.css";

/* ---------- Icons ---------- */
const ICON_PATHS = {
  house: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",
  apartment: "M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3",
  land: "M6 9a6 6 0 0 1 12 0c0 3-2 6-6 6S6 12 6 9zM12 15v6M8 21h8",
  commercial: "M3 9l2-5h14l2 5H3zM5 9v11h14V9M10 20v-5h4v5",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  arrow: "M5 12h14M13 6l6 6-6 6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  check: "M5 12.5l4.5 4.5L19 7.5",
};

function Icon({ name, size = 26 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        d={ICON_PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- Content ---------- */
const CATEGORIES = [
  { type: "house", title: "Houses", text: "Family homes and villas, ready to move into." },
  { type: "apartment", title: "Apartments", text: "Modern flats in the city, to buy or rent." },
  { type: "land", title: "Land", text: "Plots for building, farming, or investing." },
  { type: "commercial", title: "Commercial", text: "Shops, offices, and business premises." },
];

const TRUST = [
  { icon: "user", title: "Listed by owners", text: "Every listing comes from the person selling or renting." },
  { icon: "camera", title: "Photos and prices upfront", text: "See what you're getting before you reach out." },
  { icon: "calendar", title: "Visit before you decide", text: "Arrange a viewing and see the property in person." },
  { icon: "pin", title: "Across Nepal", text: "From Kathmandu and Pokhara to Biratnagar." },
];

const STEPS = [
  {
    title: "Search",
    text: "Filter by location, property type, and whether you want to buy or rent.",
  },
  {
    title: "Get in touch",
    text: "Open a listing, check the photos and price, and contact the owner directly.",
  },
  {
    title: "Visit and decide",
    text: "Book a visit, see the property in person, and choose with confidence.",
  },
];

const CTA_POINTS = ["Free account", "Photos and a price", "Enquiries sent to you"];

const HEADLINE = "Homes worth coming home to.".split(" ");
const POPULAR_PLACES = ["Kathmandu", "Lalitpur", "Pokhara", "Biratnagar"];

const LISTING_TABS = [
  { value: "", label: "All" },
  { value: "sale", label: "For sale" },
  { value: "rent", label: "For rent" },
];

const FALLBACK_IMAGE = "https://placehold.co/800x600?text=No+Image";

/* ---------- Featured card ---------- */
function PropertyCard({ property, lead }) {
  const isRent = property.listingType === "rent";
  const listingLabel =
    property.listingType === "rent"
      ? "For rent"
      : property.listingType === "sale"
        ? "For sale"
        : "";

  const price = Number(property.price);
  const hasPrice = Number.isFinite(price) && price > 0;

  return (
    <Link
      to={`/properties/${property._id}`}
      className={`home-card ${lead ? "home-card-lead" : ""}`}
    >
      <div className="home-card-image">
        <img
          src={property.images?.[0]?.imageUrl || FALLBACK_IMAGE}
          alt={property.title}
          loading="lazy"
          decoding="async"
        />
        <div className="home-card-badges">
          <span className="home-card-type">{property.propertyType}</span>
          {listingLabel && <span className="home-card-listing">{listingLabel}</span>}
        </div>
      </div>

      <div className="home-card-info">
        <h3>{property.title}</h3>
        <p className="home-card-location">
          <Icon name="pin" size={15} />
          {property.location}
        </p>
        <p className="home-card-price">
          {hasPrice ? (
            <>
              Rs. {price.toLocaleString("en-IN")}
              {isRent && <span> / month</span>}
            </>
          ) : (
            <span>Price on request</span>
          )}
        </p>
      </div>

      <span className="home-card-go" aria-hidden="true">
        <Icon name="arrow" size={18} />
      </span>
    </Link>
  );
}

function Home() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();

  const [searchLocation, setSearchLocation] = useState("");
  const [searchType, setSearchType] = useState("");
  const [searchListing, setSearchListing] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();

    const params = new URLSearchParams();
    if (searchLocation.trim()) params.set("location", searchLocation.trim());
    if (searchType) params.set("propertyType", searchType);
    if (searchListing) params.set("listingType", searchListing);

    navigate(`/properties?${params.toString()}`);
  };

  const fetchFeaturedProperties = useCallback(async () => {
    setLoading(true);
    setFailed(false);

    try {
      const response = await api.get("/api/properties");
      setProperties((response.data.properties || []).slice(0, 3));
    } catch (error) {
      console.error("Failed to load featured properties:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeaturedProperties();
  }, [fetchFeaturedProperties]);

  return (
    <main className="home-page">
      {/* ---------- Hero: a house at dusk, windows warming up ---------- */}
      <section className="home-hero">
        <div className="home-hero-media" aria-hidden="true">
          <div className="home-hero-photo">
            <div className="home-hero-drift">
              <img src={heroImage} alt="" />
              <span className="home-glow" />
            </div>
          </div>
          <div className="home-hero-shade" />
        </div>

        <div className="home-hero-content">
          <h1 aria-label="Homes worth coming home to.">
            {HEADLINE.map((word, i) => (
              <span className="home-word" key={i} aria-hidden="true">
                <span style={{ "--i": i }}>{word}</span>{" "}
              </span>
            ))}
          </h1>

          <p className="home-hero-text">
            Houses, apartments, land, and commercial property across Nepal,
            listed directly by their owners.
          </p>

          <form className="home-search" onSubmit={handleSearch}>
            <div className="home-tabs" role="group" aria-label="Sale or rent">
              {LISTING_TABS.map((tab) => (
                <button
                  type="button"
                  key={tab.label}
                  className={searchListing === tab.value ? "is-active" : ""}
                  aria-pressed={searchListing === tab.value}
                  onClick={() => setSearchListing(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="home-search-row">
              <label className="home-field">
                <Icon name="pin" size={18} />
                <input
                  type="text"
                  placeholder="Location, e.g. Kathmandu"
                  aria-label="Location"
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                />
              </label>

              <select
                aria-label="Property type"
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
              >
                <option value="">Any type</option>
                <option value="house">House</option>
                <option value="apartment">Apartment</option>
                <option value="land">Land</option>
                <option value="commercial">Commercial</option>
              </select>

              <button type="submit" className="home-search-btn">
                <Icon name="search" size={18} />
                Search
              </button>
            </div>
          </form>

          <div className="home-popular">
            <span>Popular:</span>
            {POPULAR_PLACES.map((place) => (
              <Link key={place} to={`/properties?location=${encodeURIComponent(place)}`}>
                {place}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- What you can count on: overlaps the hero edge ---------- */}
      <div className="home-trust-wrap">
        <ul className="home-trust">
          {TRUST.map((item) => (
            <li key={item.title}>
              <span className="home-trust-icon">
                <Icon name={item.icon} size={22} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* ---------- Featured: one large listing, two smaller ---------- */}
      <section className="home-section home-section-featured">
        <div className="home-heading">
          <div>
            <h2>Featured properties</h2>
            <p>Recent listings from owners across Nepal.</p>
          </div>
          <Link to="/properties" className="home-link">
            View all properties
          </Link>
        </div>

        {loading ? (
          <div className="home-featured" aria-busy="true" aria-label="Loading properties">
            <div className="home-skeleton home-skeleton-lead" />
            <div className="home-skeleton" />
            <div className="home-skeleton" />
          </div>
        ) : failed ? (
          <div className="home-state" role="alert">
            <h3>We couldn't load the properties.</h3>
            <p>Check your connection and try again.</p>
            <button type="button" className="home-btn home-btn-dark" onClick={fetchFeaturedProperties}>
              Try again
            </button>
          </div>
        ) : properties.length === 0 ? (
          <div className="home-state">
            <h3>No properties listed yet.</h3>
            <p>Be the first to put a property in front of buyers.</p>
            <Link to="/signup" className="home-btn home-btn-dark">
              Create an account
            </Link>
          </div>
        ) : (
          <div className={`home-featured home-featured-${properties.length}`}>
            {properties.map((property, i) => (
              <PropertyCard key={property._id} property={property} lead={i === 0} />
            ))}
          </div>
        )}
      </section>

      {/* ---------- Property types: four doorways, the lights come on ---------- */}
      <section className="home-section home-section-dark">
        <div className="home-heading">
          <div>
            <h2>What are you looking for?</h2>
            <p>Start with the type of property and narrow it down from there.</p>
          </div>
        </div>

        <ul className="home-doors">
          {CATEGORIES.map((item) => (
            <li key={item.type}>
              <Link to={`/properties?propertyType=${item.type}`} className="home-door">
                <span className="home-door-icon">
                  <Icon name={item.type} size={36} />
                </span>
                <span className="home-door-text">
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </span>
                <span className="home-door-go">
                  Browse
                  <Icon name="arrow" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- How it works: a real sequence, so numbered ---------- */}
      <section className="home-section" id="about">
        <div className="home-heading home-heading-center">
          <h2>How Prime Estate works</h2>
          <p>Three steps from searching to a set of keys.</p>
        </div>

        <ol className="home-steps">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <span className="home-step-num">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="home-cta">
        <img src={heroImage} alt="" aria-hidden="true" loading="lazy" />
        <div className="home-cta-content">
          <h2>Own a property? Put it in front of buyers.</h2>
          <p>
            Create a free account, list your property with photos and a price,
            and hear from people who are interested.
          </p>

          <ul className="home-cta-points">
            {CTA_POINTS.map((point) => (
              <li key={point}>
                <Icon name="check" size={18} />
                {point}
              </li>
            ))}
          </ul>

          <div className="home-cta-actions">
            <Link to="/signup" className="home-btn home-btn-primary">
              Create an account
            </Link>
            <Link to="/properties" className="home-btn home-btn-ghost">
              Browse properties
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Home;