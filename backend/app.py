"""
Karachi Real Estate Price Prediction & Market Segmentation System
Flask REST API Backend (app.py)

Loads the trained two-stage ML pipelines once at startup:
  - Stage 1: DecisionTreeRegressor (log1p target -> returns PKR directly)
  - Stage 2: K-Means (K=3) clustering on [predicted_price, area_sqft, bedrooms, baths]

Endpoints:
  GET  /api/health     -> Service & model health check
  GET  /api/locations  -> Sorted list of Karachi locations
  GET  /api/stats      -> Real dataset statistics & model metrics
  GET  /api/featured   -> 3 random real listings from cleaned data
  POST /api/predict    -> Two-stage price prediction + market segmentation

Usage (from backend/ directory):
    python app.py
"""

from __future__ import annotations

import json
import logging
import math
import os
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, redirect, request
from flask_cors import CORS

# Ensure custom sklearn transformer class is importable before joblib.load
import model_utils  # noqa: F401

# =============================================================================
# LOGGING & APP CONFIGURATION
# =============================================================================
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("karachi-price-api")

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

BACKEND_DIR = Path(__file__).resolve().parent
MODELS_DIR = BACKEND_DIR / "models"
STAGE1_PATH = MODELS_DIR / "stage1_pipeline.pkl"
KMEANS_PATH = MODELS_DIR / "kmeans_pipeline.pkl"
META_PATH = MODELS_DIR / "meta.json"
CLEANED_LISTINGS_PATH = MODELS_DIR / "cleaned_listings.csv"

VALID_PROPERTY_TYPES = {"House", "Flat"}
AREA_MIN = 100.0
AREA_MAX = 50_000.0
BED_MIN, BED_MAX = 0, 15
BATH_MIN, BATH_MAX = 0, 15

DISCLAIMER_TEXT = (
    "Based on 2018-19 Zameen.com listings. Not a certified valuation."
)


# =============================================================================
# FORMATTING HELPER
# =============================================================================
def format_pkr(amount: float) -> str:
    """Format PKR into Pakistani Lakh / Crore notation."""
    if amount >= 1e7:
        return f"PKR {amount / 1e7:.2f} Crore"
    if amount >= 1e5:
        return f"PKR {amount / 1e5:.2f} Lakh"
    return f"PKR {amount:,.0f}"


# =============================================================================
# LOAD MODELS & METADATA ONCE AT STARTUP
# =============================================================================
class ModelRegistry:
    """Holds loaded ML artifacts in memory for fast low-latency inference."""

    def __init__(self) -> None:
        self.stage1_pipeline: Any = None
        self.kmeans_pipeline: Any = None
        self.meta: dict[str, Any] = {}
        self.valid_locations: set[str] = set()
        self.featured_pool: pd.DataFrame = pd.DataFrame()
        self.loaded: bool = False
        self.load_error: str = ""

    def load(self) -> None:
        missing = [
            str(p)
            for p in (STAGE1_PATH, KMEANS_PATH, META_PATH, CLEANED_LISTINGS_PATH)
            if not p.exists()
        ]
        if missing:
            raise FileNotFoundError(
                "Missing trained model artifacts. Run `python train.py` first. "
                f"Missing files: {', '.join(missing)}"
            )

        logger.info("Loading Stage 1 Decision Tree pipeline from %s", STAGE1_PATH)
        self.stage1_pipeline = joblib.load(STAGE1_PATH)

        logger.info("Loading Stage 2 K-Means pipeline from %s", KMEANS_PATH)
        self.kmeans_pipeline = joblib.load(KMEANS_PATH)

        logger.info("Loading metadata from %s", META_PATH)
        with open(META_PATH, "r", encoding="utf-8") as f:
            self.meta = json.load(f)

        self.valid_locations = set(self.meta.get("locations", []))

        logger.info("Loading cleaned listings pool from %s", CLEANED_LISTINGS_PATH)
        df_cleaned = pd.read_csv(CLEANED_LISTINGS_PATH)
        # Keep real listings with complete bedroom/bath counts for clean Featured Property cards
        complete_mask = df_cleaned["bedrooms"].notna() & df_cleaned["baths"].notna()
        self.featured_pool = df_cleaned[complete_mask].reset_index(drop=True)
        self.loaded = True
        logger.info(
            "Startup complete: %d locations, %d featured-eligible listings loaded.",
            len(self.valid_locations),
            len(self.featured_pool),
        )


registry = ModelRegistry()
try:
    registry.load()
except Exception as exc:
    registry.load_error = f"{type(exc).__name__}: {exc}"
    logger.exception("Failed to load models on startup: %s", exc)


def ensure_models_loaded():
    if not registry.loaded:
        return (
            jsonify(
                {
                    "error": (
                        "Models are not loaded. Please run `python train.py` "
                        "inside the backend/ folder and restart the API."
                    )
                }
            ),
            503,
        )
    return None


# =============================================================================
# VALIDATION HELPERS
# =============================================================================
def parse_number(value: Any, field_name: str) -> tuple[float | None, str | None]:
    """Validate and parse a finite numeric value (rejecting booleans)."""
    if isinstance(value, bool) or value is None or value == "":
        return None, f"'{field_name}' must be a valid number."
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None, f"'{field_name}' must be a valid number."
    if not math.isfinite(num):
        return None, f"'{field_name}' must be a finite number."
    return num, None


def parse_whole_number(value: Any, field_name: str, lo: int, hi: int) -> tuple[int | None, str | None]:
    """Validate an integer field within [lo, hi]."""
    num, err = parse_number(value, field_name)
    if err:
        return None, err
    if num != int(num):
        return None, f"'{field_name}' must be a whole number between {lo} and {hi}."
    val = int(num)
    if val < lo or val > hi:
        return None, f"'{field_name}' must be between {lo} and {hi}."
    return val, None


# =============================================================================
# API ROUTES
# =============================================================================
@app.route("/", methods=["GET"])
def home():
    return redirect("http://localhost:5173", code=302)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify(
        {
            "status": "ok" if registry.loaded else "degraded",
            "models_loaded": registry.loaded,
            "load_error": registry.load_error,
        }
    )


@app.route("/api/locations", methods=["GET"])
def get_locations():
    err = ensure_models_loaded()
    if err:
        return err
    return jsonify(registry.meta.get("locations", []))


@app.route("/api/stats", methods=["GET"])
def get_stats():
    err = ensure_models_loaded()
    if err:
        return err

    ds = registry.meta.get("dataset_stats", {})
    return jsonify(
        {
            "total_listings": ds.get("cleaned_rows", 0),
            "raw_listings": ds.get("raw_rows", 0),
            "locations_count": ds.get("locations_count", 0),
            "median_price": ds.get("median_price", 0),
            "median_price_formatted": ds.get("median_price_formatted", ""),
            "house_count": ds.get("house_count", 0),
            "flat_count": ds.get("flat_count", 0),
            "data_period": registry.meta.get("data_period", "Aug 2018 - Jul 2019"),
            "disclaimer": registry.meta.get("disclaimer", DISCLAIMER_TEXT),
            "area_bounds": registry.meta.get("area_bounds", {"min": AREA_MIN, "max": AREA_MAX}),
            "segment_order": registry.meta.get("segment_order", ["Affordable", "Mid-Range", "Premium"]),
            "segment_ranges": registry.meta.get("segment_ranges", {}),
            "stage1_metrics": registry.meta.get("stage1_metrics", {}),
            "stage1_top_features": registry.meta.get("stage1_top_features", []),
            "stage2_metrics": registry.meta.get("stage2_metrics", {}),
            "cleaning_summary": registry.meta.get("cleaning_summary", []),
            "area_prices": registry.meta.get("area_prices", []),
        }
    )


@app.route("/api/area-prices", methods=["GET"])
def get_area_prices():
    err = ensure_models_loaded()
    if err:
        return err
    return jsonify(registry.meta.get("area_prices", []))


@app.route("/api/featured", methods=["GET"])
def get_featured():
    err = ensure_models_loaded()
    if err:
        return err

    pool = registry.featured_pool
    filter_type = request.args.get("type", "").strip()
    if filter_type in VALID_PROPERTY_TYPES:
        filtered = pool[pool["property_type"] == filter_type]
        if len(filtered) >= 3:
            sampled = filtered.sample(n=3)
        else:
            sampled = pool.sample(n=min(3, len(pool)))
    else:
        # Showcase a realistic random mix of Houses and Flats from the cleaned data
        houses = pool[pool["property_type"] == "House"]
        flats = pool[pool["property_type"] == "Flat"]
        if len(houses) >= 2 and len(flats) >= 1:
            sampled = pd.concat(
                [houses.sample(n=2), flats.sample(n=1)], ignore_index=True
            ).sample(frac=1)
        else:
            sampled = pool.sample(n=min(3, len(pool)))

    listings = []
    for _, row in sampled.iterrows():
        listed_price = float(row["listed_price"])
        listings.append(
            {
                "type": str(row["property_type"]),
                "location": str(row["location"]),
                "bedrooms": int(row["bedrooms"]),
                "baths": int(row["baths"]),
                "area_sqft": round(float(row["area_sqft"]), 2),
                "listed_price": round(listed_price, 2),
                "listed_price_formatted": format_pkr(listed_price),
                "segment": str(row["segment"]),
            }
        )

    return jsonify(listings)


@app.route("/api/predict", methods=["POST"])
def predict():
    err = ensure_models_loaded()
    if err:
        return err

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be a valid JSON object."}), 400

    # 1. Validate location
    location = payload.get("location")
    if not isinstance(location, str) or not location.strip():
        return jsonify({"error": "'location' is required and must be a non-empty string."}), 400
    location = location.strip()
    if location not in registry.valid_locations:
        return (
            jsonify(
                {
                    "error": (
                        f"Unknown location '{location}'. Please choose a valid "
                        "Karachi location from GET /api/locations."
                    )
                }
            ),
            400,
        )

    # 2. Validate property_type
    property_type = payload.get("property_type")
    if not isinstance(property_type, str) or property_type.strip() not in VALID_PROPERTY_TYPES:
        return (
            jsonify({"error": "'property_type' must be either 'House' or 'Flat'."}),
            400,
        )
    property_type = property_type.strip()

    # 3. Validate area_sqft (100 .. 50000)
    area_sqft, area_err = parse_number(payload.get("area_sqft"), "area_sqft")
    if area_err:
        return jsonify({"error": area_err}), 400
    assert area_sqft is not None
    if area_sqft < AREA_MIN or area_sqft > AREA_MAX:
        return (
            jsonify(
                {
                    "error": (
                        f"'area_sqft' must be between {int(AREA_MIN)} and "
                        f"{int(AREA_MAX):,} sq.ft."
                    )
                }
            ),
            400,
        )

    # 4. Validate bedrooms (0 .. 15) and baths (0 .. 15)
    bedrooms, bed_err = parse_whole_number(payload.get("bedrooms"), "bedrooms", BED_MIN, BED_MAX)
    if bed_err:
        return jsonify({"error": bed_err}), 400
    assert bedrooms is not None

    baths, bath_err = parse_whole_number(payload.get("baths"), "baths", BATH_MIN, BATH_MAX)
    if bath_err:
        return jsonify({"error": bath_err}), 400
    assert baths is not None

    # 5. Match training missingness encoding: 0 -> NaN with missing_flag = 1
    missing_flag = 1 if (bedrooms == 0 or baths == 0) else 0
    bedrooms_val = np.nan if bedrooms == 0 else float(bedrooms)
    baths_val = np.nan if baths == 0 else float(baths)

    try:
        # Stage 1: Predict listing price in PKR
        stage1_input = pd.DataFrame(
            [
                {
                    "area_sqft": float(area_sqft),
                    "bedrooms": bedrooms_val,
                    "baths": baths_val,
                    "missing_flag": missing_flag,
                    "property_type": property_type,
                    "location": location,
                }
            ]
        )
        predicted_price = float(registry.stage1_pipeline.predict(stage1_input)[0])
        predicted_price = max(predicted_price, 0.0)

        # Stage 2: Segment using [predicted_price, area_sqft, bedrooms, baths]
        stage2_input = pd.DataFrame(
            [
                {
                    "predicted_price": predicted_price,
                    "area_sqft": float(area_sqft),
                    "bedrooms": bedrooms_val,
                    "baths": baths_val,
                }
            ]
        )
        cluster_id = int(registry.kmeans_pipeline.predict(stage2_input)[0])
        segment = registry.meta["cluster_to_segment"][str(cluster_id)]
        seg_meta = registry.meta["segment_ranges"][segment]

        response_body = {
            "price": round(predicted_price, 2),
            "price_formatted": format_pkr(predicted_price),
            "cluster_id": cluster_id,
            "segment": segment,
            "segment_range": {
                "min": seg_meta["min"],
                "max": seg_meta["max"],
            },
            "disclaimer": registry.meta.get("disclaimer", DISCLAIMER_TEXT),
        }

        logger.info(
            "Predict | %s in %s (%.1f sqft, %d bed, %d bath) -> %s | Cluster %d (%s)",
            property_type,
            location,
            area_sqft,
            bedrooms,
            baths,
            response_body["price_formatted"],
            cluster_id,
            segment,
        )
        return jsonify(response_body), 200

    except Exception as exc:
        logger.exception("Prediction error: %s", exc)
        return (
            jsonify(
                {
                    "error": "An internal error occurred while generating the prediction."
                }
            ),
            500,
        )


# =============================================================================
# GLOBAL ERROR HANDLERS
# =============================================================================
@app.errorhandler(404)
def handle_404(_err):
    return jsonify({"error": "Endpoint not found."}), 404


@app.errorhandler(405)
def handle_405(_err):
    return jsonify({"error": "HTTP method not allowed for this endpoint."}), 405


@app.errorhandler(500)
def handle_500(err):
    logger.exception("Unhandled server error: %s", err)
    return jsonify({"error": "Internal server error."}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    logger.info("Starting Karachi Real Estate API on http://0.0.0.0:%d", port)
    app.run(host="0.0.0.0", port=port, debug=debug)
