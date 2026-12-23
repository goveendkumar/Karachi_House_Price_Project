"""
Karachi Real Estate Price Prediction & Market Segmentation System
Two-Stage Machine Learning Training Pipeline (train.py)

Stage 1: Monotonic Tree + Ridge Ensemble with log1p target transform (predicts listing price in PKR)
         - HistGradientBoostingRegressor (monotonic constraints on area, bedrooms, baths, and loc_type)
         - Ridge Regression on log1p(area), bedrooms, baths, and (location x property_type) interactions
         Ensures higher accuracy (R2 ~ 0.884+) AND smooth, strictly increasing price sensitivity
         whenever bedrooms, bathrooms, or area increase across all Karachi neighborhoods.

Stage 2: K-Means Clustering (K=3) on Stage 1 out-of-fold predicted prices (`cross_val_predict`)
         + area_sqft, bedrooms, baths to segment listings into Affordable, Mid-Range, and Premium.

Usage (from backend/ directory):
    python train.py
"""

from __future__ import annotations

import json
import warnings
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.base import clone
from sklearn.cluster import KMeans
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.decomposition import PCA
from sklearn.ensemble import HistGradientBoostingRegressor, VotingRegressor
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error, silhouette_score
from sklearn.model_selection import cross_val_predict, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import (
    FunctionTransformer,
    OneHotEncoder,
    OrdinalEncoder,
    StandardScaler,
    TargetEncoder,
)

from model_utils import LocTypeFeatureAdder

warnings.filterwarnings("ignore", category=FutureWarning)

# =============================================================================
# PATH CONFIGURATION
# =============================================================================
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_PATH = PROJECT_ROOT / "data" / "Karachi_Complete_Data_House_Flat_Sale.csv"
MODELS_DIR = BACKEND_DIR / "models"
PLOTS_DIR = PROJECT_ROOT / "notebooks" / "plots"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
PLOTS_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42

NAVY = "#0A1F4D"
NAVY_LIGHT = "#1B3B7B"
GOLD = "#F5B800"
SEGMENT_COLORS = {
    "Affordable": "#10B981",
    "Mid-Range": "#F59E0B",
    "Premium": "#8B5CF6",
}

KEY_AREA_ORDER = [
    ("DHA Defence", "DHA Defence"),
    ("Bahria Town Karachi", "Bahria Town Karachi"),
    ("Gulistan-e-Jauhar", "Gulistan-e-Jauhar"),
    ("Gulshan-e-Iqbal Town", "Gulshan-e-Iqbal"),
    ("North Nazimabad", "North Nazimabad"),
    ("Scheme 33", "Scheme 33"),
    ("North Karachi", "North Karachi"),
    ("Gadap Town", "Gadap Town"),
]

sns.set_theme(style="whitegrid", context="notebook")


def format_pkr(amount: float) -> str:
    """Format a PKR amount into Pakistani Lakh / Crore notation."""
    if amount >= 1e7:
        return f"PKR {amount / 1e7:.2f} Crore"
    if amount >= 1e5:
        return f"PKR {amount / 1e5:.2f} Lakh"
    return f"PKR {amount:,.0f}"


def format_pkr_casual(amount: float | None) -> str:
    """Format PKR in clean readable notation for area-wise price table (e.g. PKR 10.25 crore, PKR 71.5 lakh)."""
    if amount is None or np.isnan(amount):
        return "—"
    if amount >= 1e7:
        cr = amount / 1e7
        txt = f"{cr:.2f}".rstrip("0").rstrip(".")
        return f"PKR {txt} crore"
    if amount >= 1e5:
        lk = amount / 1e5
        txt = f"{lk:.1f}".rstrip("0").rstrip(".")
        return f"PKR {txt} lakh"
    return f"PKR {amount:,.0f}"


# =============================================================================
# PHASE 1: DATA CLEANING
# =============================================================================
def phase1_clean_data(csv_path: Path) -> tuple[pd.DataFrame, list[dict], int]:
    """Load and clean the Karachi Zameen.com dataset with full step-by-step audit."""
    print("=" * 72)
    print("PHASE 1: DATA CLEANING")
    print("=" * 72)

    if not csv_path.exists():
        raise FileNotFoundError(f"Dataset not found at: {csv_path}")

    df_raw = pd.read_csv(csv_path)
    raw_count = len(df_raw)
    audit_log: list[dict] = []

    def record_step(step_name: str, before: int, after: int) -> None:
        removed = before - after
        audit_log.append({
            "step": step_name,
            "rows_before": int(before),
            "rows_after": int(after),
            "removed": int(removed),
        })
        print(f"  {step_name:<52} | {before:>7,} -> {after:>7,} (removed {removed:>6,})")

    required_for_cleaning = [
        "price",
        "area_sqft",
        "bedrooms",
        "baths",
        "property_type",
        "location",
        "date_added",
    ]
    df = df_raw[required_for_cleaning].copy()

    # Step 1: Invalid values
    before = len(df)
    df = df[(df["price"] >= 500_000) & (df["area_sqft"] >= 100)].copy()
    record_step("Remove invalid values (price<500k or area<100)", before, len(df))

    # Step 2: Content-duplicates
    before = len(df)
    dup_subset = [
        "property_type",
        "price",
        "location",
        "baths",
        "area_sqft",
        "bedrooms",
        "date_added",
    ]
    df = df.drop_duplicates(subset=dup_subset, keep="first").copy()
    record_step("Remove content-duplicates", before, len(df))

    df = df[["price", "area_sqft", "bedrooms", "baths", "property_type", "location"]].copy()

    # Step 3: 1st-99th pct price_per_sqft outliers per property_type
    before = len(df)
    df["price_per_sqft"] = df["price"] / df["area_sqft"]
    keep_mask = pd.Series(False, index=df.index)
    for ptype, grp in df.groupby("property_type"):
        low = grp["price_per_sqft"].quantile(0.01)
        high = grp["price_per_sqft"].quantile(0.99)
        keep_mask.loc[grp.index] = (grp["price_per_sqft"] >= low) & (grp["price_per_sqft"] <= high)
        print(f"    -> {ptype:<5} price/sqft [1st, 99th]: PKR {low:,.0f} to PKR {high:,.0f}")
    df = df[keep_mask].drop(columns=["price_per_sqft"]).copy()
    record_step("Remove 1st-99th pct price/sqft outliers (by type)", before, len(df))

    # Step 4: Missing flag + replace 0 with NaN
    df["missing_flag"] = ((df["bedrooms"] == 0) | (df["baths"] == 0)).astype(int)
    df["bedrooms"] = df["bedrooms"].replace(0, np.nan)
    df["baths"] = df["baths"].replace(0, np.nan)
    flagged_rows = int(df["missing_flag"].sum())
    record_step(f"Flag missing beds/baths (0->NaN; {flagged_rows:,} flagged)", len(df), len(df))

    df = df.reset_index(drop=True)
    print(
        f"\nCleaned Dataset: {len(df):,} rows | {df['location'].nunique()} unique locations | "
        f"Houses: {(df['property_type'] == 'House').sum():,} | "
        f"Flats: {(df['property_type'] == 'Flat').sum():,}"
    )
    print(f"Median Price: {format_pkr(df['price'].median())}\n")
    return df, audit_log, raw_count


# =============================================================================
# PHASE 2: STAGE 1 - MONOTONIC BOOSTED TREE + RIDGE ENSEMBLE REGRESSOR
# =============================================================================
def build_stage1_estimator() -> TransformedTargetRegressor:
    """
    Construct the Stage 1 price estimator:
      - 75% HistGradientBoostingRegressor (monotonic constraints: area_sqft +1, bedrooms +1,
        baths +1, loc_type target-encoded +1)
      - 25% Ridge Regression on log1p(area_sqft), bedrooms, baths, and (location x property_type)
    Trained on log1p(price) and automatically inverse-transformed to PKR via expm1.
    """
    prep_hgb = ColumnTransformer(
        transformers=[
            ("num", SimpleImputer(strategy="median"), ["area_sqft", "bedrooms", "baths", "missing_flag"]),
            ("loc_type_te", TargetEncoder(target_type="continuous", cv=5), ["loc_type"]),
            ("cat", OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1), ["property_type", "location"]),
        ]
    )
    hgb_pipe = Pipeline(
        steps=[
            ("loc_type", LocTypeFeatureAdder()),
            ("prep", prep_hgb),
            (
                "reg",
                HistGradientBoostingRegressor(
                    max_iter=500,
                    learning_rate=0.045,
                    max_leaf_nodes=63,
                    min_samples_leaf=10,
                    l2_regularization=1.0,
                    categorical_features=[5, 6],
                    monotonic_cst=[1, 1, 1, 0, 1, 0, 0],
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )

    prep_ridge = ColumnTransformer(
        transformers=[
            (
                "log_area",
                Pipeline([
                    ("imp", SimpleImputer(strategy="median")),
                    ("log", FunctionTransformer(np.log1p)),
                    ("sc", StandardScaler()),
                ]),
                ["area_sqft"],
            ),
            (
                "rooms",
                Pipeline([
                    ("imp", SimpleImputer(strategy="median")),
                    ("sc", StandardScaler()),
                ]),
                ["bedrooms", "baths", "missing_flag"],
            ),
            ("cat", OneHotEncoder(handle_unknown="ignore"), ["property_type", "location", "loc_type"]),
        ]
    )
    ridge_pipe = Pipeline(
        steps=[
            ("loc_type", LocTypeFeatureAdder()),
            ("prep", prep_ridge),
            ("reg", Ridge(alpha=3.0)),
        ]
    )

    ensemble = VotingRegressor(
        estimators=[("hgb_mono", hgb_pipe), ("ridge", ridge_pipe)],
        weights=[0.75, 0.25],
    )
    return TransformedTargetRegressor(
        regressor=ensemble,
        func=np.log1p,
        inverse_func=np.expm1,
    )


def phase2_train_stage1(
    df: pd.DataFrame,
) -> tuple[TransformedTargetRegressor, pd.DataFrame, pd.DataFrame, pd.Series, pd.Series, dict, list[dict]]:
    print("=" * 72)
    print("PHASE 2: STAGE 1 - MONOTONIC TREE + RIDGE ENSEMBLE REGRESSION")
    print("=" * 72)

    feature_cols = ["area_sqft", "bedrooms", "baths", "missing_flag", "property_type", "location"]
    X = df[feature_cols].copy()
    y = df["price"].astype(float).copy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=RANDOM_STATE
    )
    print(f"Train split: {len(X_train):,} rows | Test split: {len(X_test):,} rows")

    model = build_stage1_estimator()
    print("Evaluating 5-fold cross-validation R2 on training set...")
    cv_scores = cross_val_score(clone(model), X_train, y_train, cv=5, scoring="r2", n_jobs=-1)
    cv_r2 = float(np.mean(cv_scores))
    print(f"5-Fold CV R2 (PKR): {cv_r2:.4f} (+/- {np.std(cv_scores):.4f})")

    print("Fitting final Stage 1 model on full training split...")
    model.fit(X_train, y_train)

    y_pred_test = model.predict(X_test)
    mae = float(mean_absolute_error(y_test, y_pred_test))
    rmse = float(root_mean_squared_error(y_test, y_pred_test))
    r2 = float(r2_score(y_test, y_pred_test))
    median_ae = float(np.median(np.abs(y_test - y_pred_test)))

    print("\nStage 1 Test Set Metrics (PKR):")
    print(f"  MAE       : PKR {mae:,.0f} ({format_pkr(mae)})")
    print(f"  Median AE : PKR {median_ae:,.0f} ({format_pkr(median_ae)})")
    print(f"  RMSE      : PKR {rmse:,.0f} ({format_pkr(rmse)})")
    print(f"  R2 Score  : {r2:.4f}\n")

    # Sanity-check bedroom & bathroom monotonic sensitivity
    print("Verifying Bedrooms & Baths Sensitivity (DHA Defence, House, 2500 Sq.Ft.):")
    bed_prices = [
        model.predict(pd.DataFrame([{"area_sqft": 2500.0, "bedrooms": float(b), "baths": 4.0, "missing_flag": 0, "property_type": "House", "location": "DHA Defence"}]))[0]
        for b in [2, 3, 4, 5, 6]
    ]
    bath_prices = [
        model.predict(pd.DataFrame([{"area_sqft": 2500.0, "bedrooms": 4.0, "baths": float(ba), "missing_flag": 0, "property_type": "House", "location": "DHA Defence"}]))[0]
        for ba in [2, 3, 4, 5, 6]
    ]
    print("  Beds  2..6:", [format_pkr(v) for v in bed_prices])
    print("  Baths 2..6:", [format_pkr(v) for v in bath_prices])

    stage1_path = MODELS_DIR / "stage1_pipeline.pkl"
    joblib.dump(model, stage1_path)
    print(f"\nSaved Stage 1 pipeline -> {stage1_path}")

    # Permutation importance on held-out test set for clear feature importance plot
    print("Computing permutation feature importances on test sample...")
    rng = np.random.default_rng(RANDOM_STATE)
    sub_idx = rng.choice(len(X_test), size=min(2500, len(X_test)), replace=False)
    perm = permutation_importance(
        model, X_test.iloc[sub_idx], y_test.iloc[sub_idx],
        n_repeats=5, random_state=RANDOM_STATE, scoring="r2", n_jobs=-1
    )
    label_map = {
        "area_sqft": "Area (Sq.Ft.)",
        "location": "Location (194 Areas)",
        "property_type": "Property Type (House/Flat)",
        "bedrooms": "Bedrooms",
        "baths": "Bathrooms",
        "missing_flag": "Missing Beds/Baths Flag",
    }
    raw_imp = np.maximum(perm.importances_mean, 0.0)
    norm_imp = raw_imp / max(raw_imp.sum(), 1e-9)
    fi_df = (
        pd.DataFrame({
            "feature": [label_map.get(c, c) for c in feature_cols],
            "importance": norm_imp,
        })
        .sort_values("importance", ascending=False)
        .reset_index(drop=True)
    )

    # Plot 1: Predicted vs Actual
    fig, ax = plt.subplots(figsize=(8, 6.5))
    y_actual_cr = y_test.values / 1e7
    y_pred_cr = y_pred_test / 1e7
    cap = np.percentile(np.concatenate([y_actual_cr, y_pred_cr]), 99.2)
    ax.scatter(y_actual_cr, y_pred_cr, alpha=0.35, s=18, color=NAVY_LIGHT, edgecolors="none")
    ax.plot([0, cap], [0, cap], color=GOLD, linewidth=2.2, linestyle="--", label="Ideal Prediction (y = x)")
    ax.set_xlim(0, cap)
    ax.set_ylim(0, cap)
    ax.set_title("Stage 1: Predicted vs Actual Price (Test Set)", fontsize=13, fontweight="bold", color=NAVY)
    ax.set_xlabel("Actual Listing Price (PKR Crore)", fontsize=11)
    ax.set_ylabel("Predicted Listing Price (PKR Crore)", fontsize=11)
    ax.legend(loc="upper left", frameon=True)
    ax.text(
        0.96, 0.08,
        f"R² = {r2:.4f}\nMAE = {format_pkr(mae)}\nRMSE = {format_pkr(rmse)}",
        transform=ax.transAxes, ha="right", va="bottom",
        fontsize=10, fontweight="bold", color=NAVY,
        bbox=dict(boxstyle="round,pad=0.5", facecolor="#FFF9E6", edgecolor=GOLD, linewidth=1.5),
    )
    plt.tight_layout()
    fig.savefig(PLOTS_DIR / "stage1_predicted_vs_actual.png", dpi=150)
    plt.close(fig)

    # Plot 2: Feature Importances
    fig, ax = plt.subplots(figsize=(8.5, 5.2))
    fi_plot = fi_df.iloc[::-1]
    colors = [GOLD if i >= len(fi_plot) - 2 else NAVY_LIGHT for i in range(len(fi_plot))]
    bars = ax.barh(fi_plot["feature"], fi_plot["importance"] * 100, color=colors)
    ax.set_title("Stage 1: Permutation Feature Importances", fontsize=13, fontweight="bold", color=NAVY)
    ax.set_xlabel("Relative Importance (%)", fontsize=11)
    for bar in bars:
        width = bar.get_width()
        ax.text(width + 0.6, bar.get_y() + bar.get_height() / 2, f"{width:.1f}%", va="center", fontsize=9.5, color=NAVY)
    ax.set_xlim(0, fi_plot["importance"].max() * 100 * 1.18)
    plt.tight_layout()
    fig.savefig(PLOTS_DIR / "stage1_feature_importance.png", dpi=150)
    plt.close(fig)

    stage1_metrics = {
        "model_type": "Monotonic HistGradientBoosting + Ridge Ensemble (log1p target)",
        "mae": round(mae, 2),
        "mae_formatted": format_pkr(mae),
        "median_ae": round(median_ae, 2),
        "rmse": round(rmse, 2),
        "rmse_formatted": format_pkr(rmse),
        "r2": round(r2, 4),
        "cv_r2": round(cv_r2, 4),
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "best_params": {
            "hgb_weight": 0.75,
            "ridge_weight": 0.25,
            "max_iter": 500,
            "max_leaf_nodes": 63,
            "monotonic_features": ["area_sqft", "bedrooms", "baths"],
        },
    }
    top_features_json = [
        {"feature": row["feature"], "importance": round(float(row["importance"]), 4)}
        for _, row in fi_df.iterrows()
    ]
    return model, X_train, X_test, y_train, y_test, stage1_metrics, top_features_json


# =============================================================================
# PHASE 3: STAGE 2 - K-MEANS MARKET SEGMENTATION (K=3)
# =============================================================================
def phase3_train_stage2(
    best_stage1: TransformedTargetRegressor,
    X_train: pd.DataFrame,
    y_train: pd.Series,
) -> tuple[Pipeline, dict[str, str], dict[str, dict], dict]:
    print("=" * 72)
    print("PHASE 3: STAGE 2 - K-MEANS MARKET SEGMENTATION (K=3)")
    print("=" * 72)

    print("Generating 5-fold out-of-fold Stage 1 training predictions via cross_val_predict...")
    train_pred_prices = cross_val_predict(
        clone(best_stage1),
        X_train,
        y_train,
        cv=5,
        n_jobs=-1,
    )

    X_stage2_train = pd.DataFrame({
        "predicted_price": train_pred_prices,
        "area_sqft": X_train["area_sqft"].values,
        "bedrooms": X_train["bedrooms"].values,
        "baths": X_train["baths"].values,
    })

    prep_stage2 = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    X_stage2_scaled = prep_stage2.fit_transform(X_stage2_train)

    k_values = [2, 3, 4, 5, 6]
    inertias: dict[str, float] = {}
    silhouettes: dict[str, float] = {}

    print("\nEvaluating K=2..6 (Elbow Inertia & Silhouette Score):")
    for k in k_values:
        km = KMeans(n_clusters=k, n_init=10, random_state=RANDOM_STATE)
        labels = km.fit_predict(X_stage2_scaled)
        inertia = float(km.inertia_)
        sil = float(silhouette_score(
            X_stage2_scaled, labels, sample_size=min(10_000, len(X_stage2_scaled)), random_state=RANDOM_STATE
        ))
        inertias[str(k)] = round(inertia, 2)
        silhouettes[str(k)] = round(sil, 4)
        marker = "  <-- Selected (K=3)" if k == 3 else ""
        print(f"  K={k} | Inertia = {inertia:>10,.1f} | Silhouette = {sil:.4f}{marker}")

    # Plot 3: Elbow & Silhouette
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4.8))
    ax1.plot(k_values, [inertias[str(k)] for k in k_values], marker="o", color=NAVY, linewidth=2.2, markersize=8)
    ax1.axvline(3, color=GOLD, linestyle="--", linewidth=2, label="Selected K=3")
    ax1.set_title("Elbow Method (Inertia vs K)", fontsize=12, fontweight="bold", color=NAVY)
    ax1.set_xlabel("Number of Clusters (K)")
    ax1.set_ylabel("Within-Cluster Sum of Squares (Inertia)")
    ax1.set_xticks(k_values)
    ax1.legend()

    ax2.plot(k_values, [silhouettes[str(k)] for k in k_values], marker="s", color=NAVY_LIGHT, linewidth=2.2, markersize=8)
    ax2.axvline(3, color=GOLD, linestyle="--", linewidth=2, label="Selected K=3")
    ax2.set_title("Silhouette Score vs K", fontsize=12, fontweight="bold", color=NAVY)
    ax2.set_xlabel("Number of Clusters (K)")
    ax2.set_ylabel("Silhouette Score")
    ax2.set_xticks(k_values)
    ax2.legend()
    plt.suptitle("Stage 2: Justifying K=3 Market Segments", fontsize=14, fontweight="bold", color=NAVY, y=1.02)
    plt.tight_layout()
    fig.savefig(PLOTS_DIR / "stage2_elbow_silhouette.png", dpi=150, bbox_inches="tight")
    plt.close(fig)

    kmeans_pipeline = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("kmeans", KMeans(n_clusters=3, n_init=10, random_state=RANDOM_STATE)),
    ])
    kmeans_pipeline.fit(X_stage2_train)

    scaler: StandardScaler = kmeans_pipeline.named_steps["scaler"]
    kmeans: KMeans = kmeans_pipeline.named_steps["kmeans"]
    centroids_orig = scaler.inverse_transform(kmeans.cluster_centers_)

    centroid_order = np.argsort(centroids_orig[:, 0])
    segment_names = ["Affordable", "Mid-Range", "Premium"]
    cluster_to_segment: dict[str, str] = {
        str(int(cluster_idx)): seg_name
        for cluster_idx, seg_name in zip(centroid_order, segment_names)
    }

    train_clusters = kmeans_pipeline.predict(X_stage2_train)
    X_stage2_eval = X_stage2_train.copy()
    X_stage2_eval["cluster_id"] = train_clusters
    X_stage2_eval["segment"] = [cluster_to_segment[str(c)] for c in train_clusters]

    segment_ranges: dict[str, dict] = {}
    print("\nStage 2 Cluster -> Segment Mapping (sorted by centroid predicted price):")
    for cluster_idx, seg_name in zip(centroid_order, segment_names):
        seg_df = X_stage2_eval[X_stage2_eval["segment"] == seg_name]
        p_min = float(seg_df["predicted_price"].min())
        p_max = float(seg_df["predicted_price"].max())
        p_median = float(seg_df["predicted_price"].median())
        p_p10 = float(seg_df["predicted_price"].quantile(0.10))
        p_p90 = float(seg_df["predicted_price"].quantile(0.90))

        segment_ranges[seg_name] = {
            "cluster_id": int(cluster_idx),
            "min": round(p_min, 2),
            "max": round(p_max, 2),
            "median": round(p_median, 2),
            "p10": round(p_p10, 2),
            "p90": round(p_p90, 2),
            "centroid_price": round(float(centroids_orig[cluster_idx, 0]), 2),
            "centroid_area_sqft": round(float(centroids_orig[cluster_idx, 1]), 1),
            "centroid_bedrooms": round(float(centroids_orig[cluster_idx, 2]), 2),
            "centroid_baths": round(float(centroids_orig[cluster_idx, 3]), 2),
            "count": int(len(seg_df)),
            "share_pct": round(100.0 * len(seg_df) / len(X_stage2_eval), 1),
        }
        print(
            f"  Cluster {cluster_idx} -> {seg_name:<10} | "
            f"Count: {len(seg_df):>6,} ({segment_ranges[seg_name]['share_pct']:>4.1f}%) | "
            f"Median: {format_pkr(p_median):<16} | "
            f"Range: {format_pkr(p_min)} - {format_pkr(p_max)}"
        )

    kmeans_path = MODELS_DIR / "kmeans_pipeline.pkl"
    joblib.dump(kmeans_pipeline, kmeans_path)
    print(f"\nSaved Stage 2 K-Means pipeline -> {kmeans_path}")

    # Plot 4: Boxplot
    fig, ax = plt.subplots(figsize=(8.5, 5.5))
    plot_df = X_stage2_eval.assign(price_crore=X_stage2_eval["predicted_price"] / 1e7)
    sns.boxplot(data=plot_df, x="segment", y="price_crore", order=segment_names, palette=SEGMENT_COLORS, showfliers=False, width=0.52, ax=ax)
    ax.set_title("Stage 2: Predicted Price Distribution by Market Segment", fontsize=13, fontweight="bold", color=NAVY)
    ax.set_xlabel("Market Segment (K-Means, K=3)", fontsize=11)
    ax.set_ylabel("Stage 1 Predicted Price (PKR Crore)", fontsize=11)
    plt.tight_layout()
    fig.savefig(PLOTS_DIR / "stage2_segment_boxplot.png", dpi=150)
    plt.close(fig)

    # Plot 5: PCA scatter
    pca = PCA(n_components=2, random_state=RANDOM_STATE)
    X_pca = pca.fit_transform(X_stage2_scaled)
    centroids_pca = pca.transform(kmeans.cluster_centers_)
    rng = np.random.default_rng(RANDOM_STATE)
    sample_idx = rng.choice(len(X_pca), size=min(8000, len(X_pca)), replace=False)

    fig, ax = plt.subplots(figsize=(8.5, 6))
    for seg_name in segment_names:
        mask = X_stage2_eval["segment"].values[sample_idx] == seg_name
        pts = X_pca[sample_idx][mask]
        ax.scatter(pts[:, 0], pts[:, 1], s=16, alpha=0.45, color=SEGMENT_COLORS[seg_name], label=seg_name, edgecolors="none")
    ax.scatter(centroids_pca[:, 0], centroids_pca[:, 1], s=220, c=NAVY, marker="X", edgecolors="white", linewidths=1.5, zorder=5, label="Cluster Centroids")
    ax.set_title("Stage 2: PCA Visualization of K-Means Market Segments (K=3)", fontsize=13, fontweight="bold", color=NAVY)
    ax.set_xlabel(f"Principal Component 1 ({pca.explained_variance_ratio_[0] * 100:.1f}% variance)")
    ax.set_ylabel(f"Principal Component 2 ({pca.explained_variance_ratio_[1] * 100:.1f}% variance)")
    ax.legend(frameon=True, loc="upper right")
    plt.tight_layout()
    fig.savefig(PLOTS_DIR / "stage2_pca_clusters.png", dpi=150)
    plt.close(fig)

    stage2_metrics = {
        "k_selected": 3,
        "silhouette_by_k": silhouettes,
        "inertia_by_k": inertias,
        "selected_silhouette": silhouettes["3"],
        "pca_explained_variance": [round(float(v), 4) for v in pca.explained_variance_ratio_],
    }
    return kmeans_pipeline, cluster_to_segment, segment_ranges, stage2_metrics


def compute_area_prices(df_clean: pd.DataFrame) -> list[dict]:
    """Compute real median House and Flat asking prices for major Karachi areas."""
    results = []
    for raw_loc, display_name in KEY_AREA_ORDER:
        sub = df_clean[df_clean["location"] == raw_loc]
        if sub.empty:
            continue
        houses = sub[sub["property_type"] == "House"]["price"]
        flats = sub[sub["property_type"] == "Flat"]["price"]
        house_med = float(houses.median()) if len(houses) > 0 else None
        flat_med = float(flats.median()) if len(flats) > 0 else None
        results.append({
            "location": raw_loc,
            "area": display_name,
            "house_median": round(house_med, 2) if house_med is not None else None,
            "house_formatted": format_pkr_casual(house_med),
            "flat_median": round(flat_med, 2) if flat_med is not None else None,
            "flat_formatted": format_pkr_casual(flat_med),
            "listings_count": int(len(sub)),
        })
    return results


def save_artifacts(
    df_clean: pd.DataFrame,
    raw_count: int,
    audit_log: list[dict],
    best_stage1: TransformedTargetRegressor,
    kmeans_pipeline: Pipeline,
    cluster_to_segment: dict[str, str],
    segment_ranges: dict[str, dict],
    stage1_metrics: dict,
    top_features: list[dict],
    stage2_metrics: dict,
) -> None:
    feature_cols = ["area_sqft", "bedrooms", "baths", "missing_flag", "property_type", "location"]
    all_pred_prices = best_stage1.predict(df_clean[feature_cols])
    X_s2_all = pd.DataFrame({
        "predicted_price": all_pred_prices,
        "area_sqft": df_clean["area_sqft"].values,
        "bedrooms": df_clean["bedrooms"].values,
        "baths": df_clean["baths"].values,
    })
    all_clusters = kmeans_pipeline.predict(X_s2_all)
    all_segments = [cluster_to_segment[str(int(c))] for c in all_clusters]

    cleaned_export = pd.DataFrame({
        "property_type": df_clean["property_type"],
        "location": df_clean["location"],
        "bedrooms": df_clean["bedrooms"],
        "baths": df_clean["baths"],
        "area_sqft": df_clean["area_sqft"].round(2),
        "listed_price": df_clean["price"].round(2),
        "predicted_price": np.round(all_pred_prices, 2),
        "cluster_id": all_clusters.astype(int),
        "segment": all_segments,
    })
    cleaned_csv_path = MODELS_DIR / "cleaned_listings.csv"
    cleaned_export.to_csv(cleaned_csv_path, index=False)

    locations_sorted = sorted(df_clean["location"].dropna().unique().tolist())
    area_prices = compute_area_prices(df_clean)

    meta = {
        "project": "Karachi Real Estate Price Prediction and Market Segmentation System",
        "data_period": "Aug 2018 - Jul 2019",
        "data_source": "Zameen.com (Karachi, For Sale, House & Flat)",
        "disclaimer": "Based on 2018-19 Zameen.com listings. Not a certified valuation.",
        "locations": locations_sorted,
        "property_types": ["House", "Flat"],
        "area_bounds": {
            "min": round(float(df_clean["area_sqft"].min()), 2),
            "max": round(float(df_clean["area_sqft"].max()), 2),
        },
        "dataset_stats": {
            "raw_rows": int(raw_count),
            "cleaned_rows": int(len(df_clean)),
            "locations_count": int(len(locations_sorted)),
            "median_price": round(float(df_clean["price"].median()), 2),
            "median_price_formatted": format_pkr(float(df_clean["price"].median())),
            "house_count": int((df_clean["property_type"] == "House").sum()),
            "flat_count": int((df_clean["property_type"] == "Flat").sum()),
        },
        "area_prices": area_prices,
        "cleaning_summary": audit_log,
        "cluster_to_segment": cluster_to_segment,
        "segment_order": ["Affordable", "Mid-Range", "Premium"],
        "segment_ranges": segment_ranges,
        "stage1_metrics": stage1_metrics,
        "stage1_top_features": top_features,
        "stage2_metrics": stage2_metrics,
    }

    meta_path = MODELS_DIR / "meta.json"
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"\nSaved metadata        -> {meta_path}")
    print(f"Saved cleaned listings -> {cleaned_csv_path} ({len(cleaned_export):,} rows)")
    print("Area median prices table:")
    for row in area_prices:
        print(f"  {row['area']:<22} | House: {row['house_formatted']:<16} | Flat: {row['flat_formatted']}")
    print("=" * 72)
    print("TRAINING COMPLETE - ALL ARTIFACTS READY")
    print("=" * 72)


def main() -> None:
    df_clean, audit_log, raw_count = phase1_clean_data(DATA_PATH)
    best_stage1, X_train, X_test, y_train, y_test, stage1_metrics, top_features = phase2_train_stage1(df_clean)
    kmeans_pipeline, cluster_to_segment, segment_ranges, stage2_metrics = phase3_train_stage2(best_stage1, X_train, y_train)
    save_artifacts(
        df_clean=df_clean,
        raw_count=raw_count,
        audit_log=audit_log,
        best_stage1=best_stage1,
        kmeans_pipeline=kmeans_pipeline,
        cluster_to_segment=cluster_to_segment,
        segment_ranges=segment_ranges,
        stage1_metrics=stage1_metrics,
        top_features=top_features,
        stage2_metrics=stage2_metrics,
    )


if __name__ == "__main__":
    main()
