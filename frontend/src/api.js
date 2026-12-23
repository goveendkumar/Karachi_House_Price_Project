/**
 * API client helpers for the Karachi Real Estate Price Prediction Flask backend.
 * Reads base URL from VITE_API_URL (default: http://localhost:5000).
 */

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function requestJson(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  let response;

  try {
    response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      `Unable to connect to the backend API (${API_BASE_URL}). Please verify that Flask app.py is running.`
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && data.error) ||
      `Request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return data;
}

/** GET /api/locations -> sorted array of Karachi location names */
export function fetchLocations() {
  return requestJson("/api/locations");
}

/** GET /api/stats -> real dataset statistics, segment ranges, & area prices */
export function fetchStats() {
  return requestJson("/api/stats");
}

/** GET /api/area-prices -> typical median House & Flat prices by area */
export function fetchAreaPrices() {
  return requestJson("/api/area-prices");
}

/** GET /api/featured -> 3 random real listings from cleaned data */
export function fetchFeatured(propertyType = "") {
  const query = propertyType ? `?type=${encodeURIComponent(propertyType)}` : "";
  return requestJson(`/api/featured${query}`);
}

/** POST /api/predict -> price estimate + market tier */
export function predictProperty(payload) {
  return requestJson("/api/predict", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export { API_BASE_URL };
