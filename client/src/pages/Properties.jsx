import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import api from "../api/axios";
import "./Properties.css";

const INITIAL_FILTERS = {
  location: "",
  propertyType: "",
  listingType: "",
  minPrice: "",
  maxPrice: "",
  areaUnit: "",
  minArea: "",
  maxArea: "",
  minBedrooms: "",
  maxBedrooms: "",
  minBathrooms: "",
  maxBathrooms: "",
  sort: "newest",
};

const LISTING_OPTIONS = [
  { value: "", label: "All" },
  { value: "sale", label: "Buy" },
  { value: "rent", label: "Rent" },
];

const ADVANCED_KEYS = [
  "minPrice",
  "maxPrice",
  "areaUnit",
  "minArea",
  "maxArea",
  "minBedrooms",
  "maxBedrooms",
  "minBathrooms",
  "maxBathrooms",
];

const AREA_UNIT_LABELS = {
  aana: "Aana",
  ropani: "Ropani",
  sqft: "sq ft",
  sqm: "sq m",
  dhur: "Dhur",
  katha: "Katha",
};

const formatNumber = (value) => Number(value).toLocaleString("en-IN");

const rangeLabel = (min, max, format = (v) => v) => {
  if (min && max) return `${format(min)} – ${format(max)}`;
  if (min) return `${format(min)}+`;
  return `Up to ${format(max)}`;
};

/* Small inline icons */
const PinIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <path
      d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const BedIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
    <path
      d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const BathIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
    <path
      d="M4 12h16v2a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-2ZM6 12V6a2 2 0 0 1 3.5-1.3M7 18l-1 2M17 18l1 2"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const AreaIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
    <path
      d="M4 4h16v16H4zM4 9h5M4 14h3M9 4v5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function Properties() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const getInitialFilters = () => ({
    ...INITIAL_FILTERS,
    location: searchParams.get("location") || "",
    propertyType: searchParams.get("propertyType") || "",
    listingType: searchParams.get("listingType") || "",
  });

  const [filters, setFilters] = useState(getInitialFilters);
  const [appliedFilters, setAppliedFilters] = useState(getInitialFilters);

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProperties, setTotalProperties] = useState(0);

  // Fetch properties whenever applied filters or page changes
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        setError("");

        const params = {
          ...appliedFilters,
          page,
          limit: 9,
        };

        // Remove empty filter values
        Object.keys(params).forEach((key) => {
          if (params[key] === "") {
            delete params[key];
          }
        });

        const response = await api.get("/api/properties", { params });

        setProperties(response.data.properties || []);
        setTotalPages(response.data.totalPages || 1);
        setTotalProperties(
          response.data.totalProperties ?? response.data.count ?? 0
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load properties. Please try again."
        );
        setProperties([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [appliedFilters, page]);

  // Active filter chips (built from applied filters)
  const activeChips = useMemo(() => {
    const f = appliedFilters;
    const chips = [];

    if (f.location)
      chips.push({ id: "location", label: f.location, keys: ["location"] });

    if (f.propertyType)
      chips.push({
        id: "propertyType",
        label: f.propertyType,
        keys: ["propertyType"],
        capitalize: true,
      });

    if (f.listingType)
      chips.push({
        id: "listingType",
        label: f.listingType === "rent" ? "For rent" : "For sale",
        keys: ["listingType"],
      });

    if (f.minPrice || f.maxPrice)
      chips.push({
        id: "price",
        label: `Rs. ${rangeLabel(f.minPrice, f.maxPrice, formatNumber)}`,
        keys: ["minPrice", "maxPrice"],
      });

    if (f.minArea || f.maxArea || f.areaUnit) {
      const unit = AREA_UNIT_LABELS[f.areaUnit] || "";
      const range =
        f.minArea || f.maxArea ? rangeLabel(f.minArea, f.maxArea) : "";
      chips.push({
        id: "area",
        label: `${range} ${unit}`.trim(),
        keys: ["minArea", "maxArea", "areaUnit"],
      });
    }

    if (f.minBedrooms || f.maxBedrooms)
      chips.push({
        id: "bedrooms",
        label: `${rangeLabel(f.minBedrooms, f.maxBedrooms)} beds`,
        keys: ["minBedrooms", "maxBedrooms"],
      });

    if (f.minBathrooms || f.maxBathrooms)
      chips.push({
        id: "bathrooms",
        label: `${rangeLabel(f.minBathrooms, f.maxBathrooms)} baths`,
        keys: ["minBathrooms", "maxBathrooms"],
      });

    return chips;
  }, [appliedFilters]);

  const advancedCount = ADVANCED_KEYS.filter((key) => appliedFilters[key]).length;

  // Update individual filter
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  // Apply filters
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  // Reset all filters (keeps current sort)
  const handleClearFilters = () => {
    const reset = { ...INITIAL_FILTERS, sort: appliedFilters.sort };
    setFilters(reset);
    setAppliedFilters(reset);
    setPage(1);
  };

  // Remove a single applied filter
  const handleRemoveChip = (keys) => {
    const cleared = Object.fromEntries(keys.map((key) => [key, ""]));
    setFilters((prev) => ({ ...prev, ...cleared }));
    setAppliedFilters((prev) => ({ ...prev, ...cleared }));
    setPage(1);
  };

  // Sorting applies immediately
  const handleSortChange = (e) => {
    const sort = e.target.value;
    setFilters((prev) => ({ ...prev, sort }));
    setAppliedFilters((prev) => ({ ...prev, sort }));
    setPage(1);
  };

  const changePage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="properties-page">
      {/* PAGE HEADER */}
      <section className="properties-header">
        <div className="properties-header-text">
          <h1>
            Explore <span>Properties</span>
          </h1>
          <p>
            Houses, apartments, land and commercial spaces that match your
            lifestyle and investment goals.
          </p>
        </div>
      </section>

      {/* FILTER SECTION */}
      <section className="properties-filter-section" aria-label="Search properties">
        <form onSubmit={handleSearch}>
          {/* MAIN FILTERS */}
          <div className="main-filters">
            <div className="filter-group location-filter">
              <label htmlFor="location">Location</label>
              <div className="input-with-icon">
                <PinIcon />
                <input
                  id="location"
                  type="text"
                  name="location"
                  placeholder="City, area or neighbourhood"
                  value={filters.location}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="propertyType">Property type</label>
              <select
                id="propertyType"
                name="propertyType"
                value={filters.propertyType}
                onChange={handleFilterChange}
              >
                <option value="">All types</option>
                <option value="house">House</option>
                <option value="land">Land</option>
                <option value="apartment">Apartment</option>
                <option value="commercial">Commercial</option>
              </select>
            </div>

            <div className="filter-group">
              <span className="filter-label" id="listing-label">
                Listing
              </span>
              <div
                className="segmented"
                role="radiogroup"
                aria-labelledby="listing-label"
              >
                {LISTING_OPTIONS.map((option) => (
                  <button
                    key={option.value || "all"}
                    type="button"
                    role="radio"
                    aria-checked={filters.listingType === option.value}
                    className={
                      filters.listingType === option.value ? "is-active" : ""
                    }
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        listingType: option.value,
                      }))
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="filter-search-button">
              Search
            </button>
          </div>

          {/* ADVANCED TOGGLE */}
          <div className="advanced-filter-toggle">
            <button
              type="button"
              aria-expanded={showAdvanced}
              aria-controls="advanced-filters"
              onClick={() => setShowAdvanced((prev) => !prev)}
            >
              <span className={`toggle-icon ${showAdvanced ? "is-open" : ""}`}>
                +
              </span>
              {showAdvanced ? "Hide advanced filters" : "Advanced filters"}
              {advancedCount > 0 && (
                <em className="filter-badge">{advancedCount}</em>
              )}
            </button>

            <button
              type="button"
              className="clear-filter-button"
              onClick={handleClearFilters}
            >
              Clear all
            </button>
          </div>

          {/* ADVANCED FILTERS */}
          {showAdvanced && (
            <div className="advanced-filters" id="advanced-filters">
              <fieldset className="range-group">
                <legend>Price (Rs.)</legend>
                <div className="range-fields">
                  <input
                    id="minPrice"
                    type="number"
                    name="minPrice"
                    min="0"
                    placeholder="Min"
                    aria-label="Minimum price"
                    value={filters.minPrice}
                    onChange={handleFilterChange}
                  />
                  <span className="range-divider">to</span>
                  <input
                    id="maxPrice"
                    type="number"
                    name="maxPrice"
                    min="0"
                    placeholder="Max"
                    aria-label="Maximum price"
                    value={filters.maxPrice}
                    onChange={handleFilterChange}
                  />
                </div>
              </fieldset>

              <fieldset className="range-group">
                <legend>Area</legend>
                <div className="range-fields">
                  <input
                    id="minArea"
                    type="number"
                    name="minArea"
                    min="0"
                    placeholder="Min"
                    aria-label="Minimum area"
                    value={filters.minArea}
                    onChange={handleFilterChange}
                  />
                  <span className="range-divider">to</span>
                  <input
                    id="maxArea"
                    type="number"
                    name="maxArea"
                    min="0"
                    placeholder="Max"
                    aria-label="Maximum area"
                    value={filters.maxArea}
                    onChange={handleFilterChange}
                  />
                  <select
                    id="areaUnit"
                    name="areaUnit"
                    aria-label="Area unit"
                    className="range-unit"
                    value={filters.areaUnit}
                    onChange={handleFilterChange}
                  >
                    <option value="">Any unit</option>
                    <option value="aana">Aana</option>
                    <option value="ropani">Ropani</option>
                    <option value="sqft">Square feet</option>
                    <option value="sqm">Square meter</option>
                    <option value="dhur">Dhur</option>
                    <option value="katha">Katha</option>
                  </select>
                </div>
              </fieldset>

              <fieldset className="range-group">
                <legend>Bedrooms</legend>
                <div className="range-fields">
                  <input
                    id="minBedrooms"
                    type="number"
                    name="minBedrooms"
                    min="0"
                    placeholder="Min"
                    aria-label="Minimum bedrooms"
                    value={filters.minBedrooms}
                    onChange={handleFilterChange}
                  />
                  <span className="range-divider">to</span>
                  <input
                    id="maxBedrooms"
                    type="number"
                    name="maxBedrooms"
                    min="0"
                    placeholder="Max"
                    aria-label="Maximum bedrooms"
                    value={filters.maxBedrooms}
                    onChange={handleFilterChange}
                  />
                </div>
              </fieldset>

              <fieldset className="range-group">
                <legend>Bathrooms</legend>
                <div className="range-fields">
                  <input
                    id="minBathrooms"
                    type="number"
                    name="minBathrooms"
                    min="0"
                    placeholder="Min"
                    aria-label="Minimum bathrooms"
                    value={filters.minBathrooms}
                    onChange={handleFilterChange}
                  />
                  <span className="range-divider">to</span>
                  <input
                    id="maxBathrooms"
                    type="number"
                    name="maxBathrooms"
                    min="0"
                    placeholder="Max"
                    aria-label="Maximum bathrooms"
                    value={filters.maxBathrooms}
                    onChange={handleFilterChange}
                  />
                </div>
              </fieldset>

              <div className="advanced-apply">
                <button type="submit" className="filter-search-button">
                  Apply filters
                </button>
              </div>
            </div>
          )}
        </form>

        {/* ACTIVE FILTER CHIPS */}
        {activeChips.length > 0 && (
          <ul className="active-filters" aria-label="Applied filters">
            {activeChips.map((chip) => (
              <li key={chip.id}>
                <button
                  type="button"
                  className={`filter-chip ${chip.capitalize ? "is-capitalized" : ""}`}
                  onClick={() => handleRemoveChip(chip.keys)}
                  aria-label={`Remove filter: ${chip.label}`}
                >
                  {chip.label}
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* PROPERTY LISTINGS */}
      <section className="properties-content">
        <div className="properties-section-heading">
          <div>
            <h2>Available properties</h2>
            {!loading && !error && (
              <p className="properties-results-count">
                Showing {properties.length} of {totalProperties} properties
              </p>
            )}
          </div>

          <div className="properties-sort">
            <label htmlFor="sort">Sort by</label>
            <select
              id="sort"
              name="sort"
              value={appliedFilters.sort}
              onChange={handleSortChange}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="properties-grid" aria-busy="true" aria-live="polite">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="property-card property-skeleton" key={index}>
                <div className="skeleton-image"></div>
                <div className="property-info">
                  <div className="skeleton-line skeleton-line-lg"></div>
                  <div className="skeleton-line skeleton-line-sm"></div>
                  <div className="skeleton-line skeleton-line-md"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="properties-state properties-error" role="alert">
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button
              type="button"
              className="property-button state-button"
              onClick={() => setAppliedFilters((prev) => ({ ...prev }))}
            >
              Try again
            </button>
          </div>
        ) : properties.length === 0 ? (
          <div className="properties-state">
            <h3>No properties found</h3>
            <p>Try removing a filter or searching a wider location.</p>
            <button
              type="button"
              className="property-button state-button"
              onClick={handleClearFilters}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="properties-grid">
            {properties.map((property) => (
              <article className="property-card" key={property._id}>
                <div className="property-image-wrapper">
                  <img
                    src={
                      property.images?.[0]?.imageUrl ||
                      "https://placehold.co/600x400?text=No+Image"
                    }
                    alt={property.title || "Property"}
                    className="property-image"
                    loading="lazy"
                  />

                  <span className="property-type">{property.propertyType}</span>

                  <span
                    className={`property-listing-type ${
                      property.listingType === "rent" ? "is-rent" : "is-sale"
                    }`}
                  >
                    For {property.listingType}
                  </span>
                </div>

                <div className="property-info">
                  <h3>{property.title}</h3>

                  <p className="property-location">
                    <PinIcon />
                    {property.location}
                  </p>

                  {(property.bedrooms != null ||
                    property.bathrooms != null ||
                    property.area != null) && (
                    <ul className="property-meta">
                      {property.bedrooms != null && (
                        <li>
                          <BedIcon />
                          {property.bedrooms} Beds
                        </li>
                      )}
                      {property.bathrooms != null && (
                        <li>
                          <BathIcon />
                          {property.bathrooms} Baths
                        </li>
                      )}
                      {property.area != null && (
                        <li>
                          <AreaIcon />
                          {property.area}{" "}
                          {AREA_UNIT_LABELS[property.areaUnit] ||
                            property.areaUnit ||
                            ""}
                        </li>
                      )}
                    </ul>
                  )}

                  <div className="property-card-bottom">
                    <div>
                      <span className="property-price-label">
                        {property.listingType === "rent"
                          ? "Monthly rent"
                          : "Price"}
                      </span>
                      <p className="property-price">
                        Rs. {formatNumber(property.price)}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="property-button"
                      onClick={() => navigate(`/properties/${property._id}`)}
                      aria-label={`View details of ${property.title}`}
                    >
                      View details
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* PAGINATION */}
        {!loading && !error && properties.length > 0 && totalPages > 1 && (
          <nav className="properties-pagination" aria-label="Pagination">
            <button disabled={page === 1} onClick={() => changePage(page - 1)}>
              ← Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() => changePage(page + 1)}
            >
              Next →
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}

export default Properties;