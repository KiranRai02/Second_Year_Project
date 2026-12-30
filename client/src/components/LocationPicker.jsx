import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { SearchBoxCore, SessionToken } from "@mapbox/search-js-core";
import "mapbox-gl/dist/mapbox-gl.css";

const DEFAULT_POSITION = {
  latitude: 26.4525,
  longitude: 87.2718,
};

function LocationPicker({ value, onChange, onConfirmChange }) {
  const mapContainerRef = useRef(null);
  const onConfirmChangeRef = useRef(onConfirmChange);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const searchRef = useRef(null);
  const sessionTokenRef = useRef(null);
  const debounceRef = useRef(null);
  const requestIdRef = useRef(0);
  const onChangeRef = useRef(onChange);

  const [position, setPosition] = useState(value || null);
  const [mapReady, setMapReady] = useState(false);

  const [searchText, setSearchText] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [confirmed, setConfirmed] = useState(Boolean(value));

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onConfirmChangeRef.current = onConfirmChange;
  }, [onConfirmChange]);

  useEffect(() => {
    setPosition(value || null);

    if (value && mapRef.current) {
      mapRef.current.flyTo({
        center: [value.longitude, value.latitude],
        zoom: 15,
        essential: true,
      });
    }
  }, [value]);

  // Initialize Mapbox and Search Box
  useEffect(() => {
    const token = import.meta.env.VITE_MAPBOX_TOKEN;

    if (!token || !mapContainerRef.current) {
      console.error("Mapbox access token is missing.");
      return;
    }

    mapboxgl.accessToken = token;

    searchRef.current = new SearchBoxCore({
      accessToken: token,
    });

    sessionTokenRef.current = new SessionToken();

    const initialPosition = value || DEFAULT_POSITION;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [initialPosition.longitude, initialPosition.latitude],
      zoom: value ? 15 : 12,
    });

    mapRef.current = map;

    map.addControl(new mapboxgl.NavigationControl(), "top-right");

    map.on("load", () => {
      setMapReady(true);
    });

    map.on("click", (event) => {
      const coordinates = {
        latitude: event.lngLat.lat,
        longitude: event.lngLat.lng,
      };

      setPosition(coordinates);
      setConfirmed(true);
      onChangeRef.current(coordinates);
      onConfirmChangeRef.current?.(true);
    });

    return () => {
      clearTimeout(debounceRef.current);
      requestIdRef.current++;

      markerRef.current?.remove();
      markerRef.current = null;

      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Search suggestions
  useEffect(() => {
    clearTimeout(debounceRef.current);

    const query = searchText.trim();

    if (query.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const requestId = ++requestIdRef.current;

    debounceRef.current = setTimeout(async () => {
      try {
        setSearching(true);
        setSearchError("");

        const center = mapRef.current?.getCenter();

        const result = await searchRef.current.suggest(query, {
          sessionToken: sessionTokenRef.current,
          country: "NP",
          language: "en",
          limit: 5,
          proximity: center
            ? [center.lng, center.lat]
            : [DEFAULT_POSITION.longitude, DEFAULT_POSITION.latitude],
        });

        if (requestId !== requestIdRef.current) return;

        setSuggestions(result.suggestions || []);
      } catch (error) {
        if (requestId !== requestIdRef.current) return;

        console.error("Location search error:", error);
        setSuggestions([]);
        setSearchError("Unable to search locations. Please try again.");
      } finally {
        if (requestId === requestIdRef.current) {
          setSearching(false);
        }
      }
    }, 350);

    return () => clearTimeout(debounceRef.current);
  }, [searchText]);

  // Select a search result
  const handleSearchSelect = async (suggestion) => {
    try {
      setSearching(true);
      setSearchError("");
      setSuggestions([]);

      const result = await searchRef.current.retrieve(suggestion, {
        sessionToken: sessionTokenRef.current,
      });

      const feature = result.features?.[0];

      if (!feature?.geometry?.coordinates) {
        setSearchError("Could not find coordinates for this location.");
        return;
      }

      const [longitude, latitude] = feature.geometry.coordinates;

      const coordinates = {
        latitude,
        longitude,
      };

      // Move map to the searched location.
      // Seller must confirm by clicking or dragging the marker.
      setPosition(coordinates);
      setConfirmed(false);

      onChangeRef.current(coordinates);
      onConfirmChangeRef.current?.(false);

      mapRef.current?.flyTo({
        center: [longitude, latitude],
        zoom: 16,
        essential: true,
      });

      setSearchText(
        suggestion.name +
          (suggestion.place_formatted ? `, ${suggestion.place_formatted}` : ""),
      );

      // Start a new search session after retrieval.
      sessionTokenRef.current = new SessionToken();
    } catch (error) {
      console.error("Location selection error:", error);
      setSearchError("Could not select this location. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  // Update or create the draggable marker
  useEffect(() => {
    const map = mapRef.current;

    if (!map || !mapReady) return;

    if (!position) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const coordinates = [position.longitude, position.latitude];

    if (!markerRef.current) {
      const marker = new mapboxgl.Marker({
        color: "#2563eb",
        draggable: true,
      })
        .setLngLat(coordinates)
        .addTo(map);

      marker.on("dragend", () => {
        const lngLat = marker.getLngLat();

        const selectedCoordinates = {
          latitude: lngLat.lat,
          longitude: lngLat.lng,
        };

        setPosition(selectedCoordinates);
        setConfirmed(true);

        onChangeRef.current(selectedCoordinates);
        onConfirmChangeRef.current?.(true);
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat(coordinates);
    }
  }, [position, mapReady]);

  return (
    <div className="location-picker">
      <p>Search for your property location or select it directly on the map.</p>

      {/* Location Search */}
      <div style={{ position: "relative", marginBottom: "12px" }}>
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search area, city, street or landmark..."
          autoComplete="off"
          style={{
            width: "100%",
            padding: "13px 15px",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            fontSize: "15px",
            boxSizing: "border-box",
            outline: "none",
          }}
        />

        {searching && <p style={{ fontSize: "13px" }}>Searching...</p>}

        {suggestions.length > 0 && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              zIndex: 10,
              background: "#fff",
              border: "1px solid #ddd",
              borderRadius: "8px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
              overflow: "hidden",
            }}
          >
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.mapbox_id}
                type="button"
                onClick={() => handleSearchSelect(suggestion)}
                style={{
                  display: "block",
                  width: "100%",
                  padding: "12px 15px",
                  textAlign: "left",
                  background: "#fff",
                  border: "none",
                  borderBottom: "1px solid #eee",
                  cursor: "pointer",
                }}
              >
                <strong>{suggestion.name}</strong>
                <br />
                <small style={{ color: "#64748b" }}>
                  {suggestion.place_formatted}
                </small>
              </button>
            ))}
          </div>
        )}
      </div>

      {searchError && (
        <p style={{ color: "#dc2626", fontSize: "13px" }}>{searchError}</p>
      )}

      {/* Map */}
      <div
        ref={mapContainerRef}
        style={{
          height: "400px",
          width: "100%",
          borderRadius: "10px",
          overflow: "hidden",
        }}
      />

      <p style={{ fontSize: "13px", color: "#64748b" }}>
        Search for a location, then click the map or drag the blue marker to
        confirm the exact property location.
      </p>

      {position && (
        <div className="selected-coordinates">
          <strong>Selected location:</strong>
          <br />
          Latitude: {position.latitude.toFixed(6)}
          <br />
          Longitude: {position.longitude.toFixed(6)}
          <br />
          {confirmed ? (
            <span style={{ color: "#16a34a" }}>Location confirmed</span>
          ) : (
            <span style={{ color: "#d97706" }}>
              Please confirm the marker position
            </span>
          )}
        </div>
      )}

      {!position && <p className="location-hint">No location selected yet.</p>}
    </div>
  );
}

export default LocationPicker;
