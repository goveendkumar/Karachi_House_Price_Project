# Karachi Real Estate Price Prediction & Market Segmentation System

A complete full-stack + two-stage Machine Learning university project (**Machine Learning Lab**) that estimates Karachi residential property listing prices (Houses & Flats, For Sale) and assigns each property to a data-driven market tier (**Affordable**, **Mid-Range**, or **Premium**).

> **Important Disclaimer:** Models are trained on historical **Aug 2018 – Jul 2019** Zameen.com Karachi asking prices. This web application is an academic decision-support tool and **not** a certified property valuation.

---

## 1. Two-Stage Machine Learning Architecture

```text
Property Input (Location, Type, Area, Beds, Baths)
        │
        ▼
┌──────────────────────────────────────────────────────────┐
│ STAGE 1 — Supervised Regression (DecisionTreeRegressor)  │
│ • ColumnTransformer: Median Imputer + StandardScaler     │
│   (numeric) & Most-Frequent + OneHotEncoder (categorical)│
│ • TransformedTargetRegressor(log1p / expm1) -> PKR       │
│ • 5-Fold GridSearchCV (80/20 split, random_state=42)     │
└──────────────────────────────────────────────────────────┘
        │  Predicted Price (PKR)
        │  [Training uses 5-fold cross_val_predict to prevent leakage]
        ▼
┌──────────────────────────────────────────────────────────┐
│ STAGE 2 — Unsupervised Segmentation (K-Means, K=3)       │
│ • Inputs: [predicted_price, area_sqft, bedrooms, baths]  │
│ • Median Imputer -> StandardScaler -> KMeans(K=3)        │
│ • Clusters sorted by centroid predicted price:           │
│   Cluster 0: Affordable | Cluster 1: Mid-Range |         │
│   Cluster 2: Premium                                     │
└──────────────────────────────────────────────────────────┘
```

### Verified Training Results (from `backend/models/meta.json`)

#### Phase 1 — Data Cleaning Audit
| Step | Rows Before | Rows After | Removed |
|---|---:|---:|---:|
| Raw Zameen.com Karachi Dataset | 42,879 | 42,879 | 0 |
| Remove invalid values (`price < 500,000` or `area_sqft < 100`) | 42,879 | 42,862 | 17 |
| Remove content-duplicates (`type, price, location, baths, area, beds, date_added`) | 42,862 | 34,903 | 7,959 |
| Remove 1st–99th percentile `price_per_sqft` outliers (per `property_type`) | 34,903 | 34,228 | 675 |
| Create `missing_flag` (`beds==0` or `baths==0`) & replace `0 -> NaN` | 34,228 | 34,228 | 0 (7,724 flagged) |

- **Cleaned Listings:** `34,228` (`17,137` Houses, `17,091` Flats)
- **Unique Locations:** `194` Karachi neighborhoods
- **Median Price:** `PKR 1.30 Crore` (`PKR 13,000,000`)

#### Phase 2 — Stage 1 Decision Tree Regressor (Held-Out 20% Test Set: 6,846 rows)
- **Best Hyperparameters:** `max_depth=25`, `min_samples_leaf=2`, `min_samples_split=40`
- **Test R² Score:** `0.8752` (5-Fold CV R²: `0.9093`)
- **Test MAE:** `PKR 57.68 Lakh` (`PKR 5,767,782`) — Median AE: `PKR 20.78 Lakh`
- **Test RMSE:** `PKR 1.49 Crore` (`PKR 14,864,411`)
- **Top Drivers:** `area_sqft` (85.0%), `Location: DHA Defence` (3.1%), `Location: Bahria Town Karachi` (2.6%), `Type: House` (2.4%)

#### Phase 3 — Stage 2 K-Means Segmentation (`K = 3`)
- **K Selection Justification:** Elbow drop from `K=2` (`57,300`) to `K=3` (`40,377`) with strong **Silhouette = `0.5824`**, followed by a sharp drop at `K=4` (`0.3845`).
- **Segments (sorted by inverse-transformed centroid predicted price):**
  - **Cluster 0 — Affordable:** `76.6%` of listings | Centroid: `PKR 1.35 Crore` | Median: `PKR 1.00 Crore`
  - **Cluster 1 — Mid-Range:** `20.3%` of listings | Centroid: `PKR 5.43 Crore` | Median: `PKR 4.51 Crore`
  - **Cluster 2 — Premium:** `3.1%` of listings | Centroid: `PKR 19.35 Crore` | Median: `PKR 18.06 Crore`

Diagnostic plots are saved in `notebooks/plots/`:
- `stage1_predicted_vs_actual.png`
- `stage1_feature_importance.png`
- `stage2_elbow_silhouette.png`
- `stage2_segment_boxplot.png`
- `stage2_pca_clusters.png`

---

## 2. Folder Structure

```text
Karachi Price App/
├── .gitignore
├── render.yaml
├── data/
│   └── Karachi_Complete_Data_House_Flat_Sale.csv
├── notebooks/
│   ├── training.ipynb
│   └── plots/
├── backend/
│   ├── train.py
│   ├── app.py
│   ├── requirements.txt
│   └── models/
│       ├── stage1_pipeline.pkl
│       ├── kmeans_pipeline.pkl
│       ├── meta.json
│       └── cleaned_listings.csv
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   ├── .env.example
│   ├── public/images/
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── api.js
│       ├── index.css
│       ├── utils/formatters.js
│       └── components/
│           ├── Navbar.jsx
│           ├── Hero.jsx
│           ├── PredictForm.jsx
│           ├── ResultCard.jsx
│           ├── SegmentBadge.jsx
│           ├── CategoryCards.jsx
│           ├── FeaturedCard.jsx
│           ├── InsightsPanel.jsx
│           ├── AboutModel.jsx
│           └── Footer.jsx
└── README.md
```

---

## 3. Setup & Run Instructions

### Backend (ML Training + Flask API)
Open Terminal 1 inside the `backend/` folder:

```bash
cd backend
pip install -r requirements.txt
python train.py
python app.py
```

- `python train.py` cleans the dataset, trains Stage 1 & Stage 2 pipelines, generates diagnostic plots in `notebooks/plots/`, and writes models + `meta.json` into `backend/models/`. *(Pre-trained models are already included so you can run `python app.py` directly or retrain anytime.)*
- The Flask API runs on **`http://localhost:5000`**.

### Frontend (React + Vite)
Open Terminal 2 inside the `frontend/` folder:

```bash
cd frontend
npm install
npm run dev
```

- Open the local URL printed by Vite (default: **`http://localhost:5173`**).
- Optional: copy `.env.example` to `.env` if you host the Flask API on a different URL (`VITE_API_URL=http://localhost:5000`).

### Deploy for sharing

The Flask API and React frontend must be hosted separately. The root `render.yaml` configures the API for Render; deploy it from the GitHub repository using Render's Blueprint flow. Keep `backend/models/` in the repository because the API loads these artifacts at startup. The raw `data/` and `notebooks/` directories are excluded by `.gitignore`.

After the Render service is live, verify `https://<render-service>.onrender.com/api/health` returns `"status":"ok"`. Import the same GitHub repository into Vercel with `frontend/` as the root directory, then set the `VITE_API_URL` environment variable to the Render service base URL (without `/api`). Vercel builds the Vite app with `npm run build` and publishes `dist/`; the resulting `.vercel.app` URL can be shared.

### Jupyter Notebook (Optional)
Open `notebooks/training.ipynb` in JupyterLab or VS Code and run all cells to reproduce the full data cleaning, hyperparameter tuning, clustering, and inline visualizations.

---

## 4. API Endpoints Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check confirming models are loaded |
| `GET` | `/api/locations` | Sorted array of valid Karachi locations |
| `GET` | `/api/stats` | Cleaned dataset statistics, segment ranges, and model metrics from `meta.json` |
| `GET` | `/api/featured` | 3 random real cleaned listings (`?type=House` or `?type=Flat` optional) |
| `POST` | `/api/predict` | Validates input, runs Stage 1 + Stage 2, returns price, cluster ID, segment, range & disclaimer |

---

## 5. Manual Test Checklist (5 Sample Properties)

Use these 5 verified properties in the UI (or via `POST /api/predict`) to confirm end-to-end behavior across all three market segments:

| # | Location | Type | Area (Sq.Ft.) | Beds | Baths | Verified Model Output | Expected Segment |
|---|---|---|---:|---:|---:|---|---|
| 1 | `Gulistan-e-Jauhar` | `Flat` | `950` | `2` | `2` | `PKR 47.24 Lakh` | **Affordable** (Cluster 0, Green) |
| 2 | `North Nazimabad` | `Flat` | `1,400` | `3` | `3` | `PKR 68.43 Lakh` | **Affordable** (Cluster 0, Green) |
| 3 | `Scheme 33` | `House` | `2,178` (8 Marla) | `4` | `4` | `PKR 1.83 Crore` | **Affordable** (Cluster 0, Green) |
| 4 | `DHA Defence` | `House` | `4,500` (~16.5 Marla) | `5` | `6` | `PKR 6.65 Crore` | **Mid-Range** (Cluster 1, Amber) |
| 5 | `Clifton` | `House` | `9,000` (~1.65 Kanal) | `6` | `7` | `PKR 12.77 Crore` | **Premium** (Cluster 2, Purple) |

**Extra edge-case checks:**
- Toggle **Sq.Ft. ↔ Marla** (`5 Marla` = `1,361.25 Sq.Ft.`) and confirm conversion hint + valid prediction.
- Set **Beds = 0** or **Baths = 0** (auto-imputed via `missing_flag = 1`) and verify prediction still succeeds cleanly.
- Enter **Area = 50** (below 100 sq.ft.) and verify inline client-side validation + HTTP `400` backend guard.
- Click **"Predict this"** on any Featured Property card to compare predicted price against the real Zameen.com asking price.

---

## 6. Viva Notes — Key Design Decisions & Limitations

### Why a Two-Stage Pipeline with `cross_val_predict`?
1. **Inference parity:** At test/deployment time, the true listing price is unknown—only Stage 1's *predicted* price exists. Training K-Means on actual prices would introduce train-serve skew.
2. **Leakage prevention:** Generating Stage 1 training predictions in-sample (`model.predict(X_train)`) produces overly optimistic residuals. Using 5-fold `cross_val_predict` gives realistic out-of-fold price estimates for Stage 2 K-Means training.
3. **Target leakage avoidance:** `price_bin` is derived directly from `price` and is strictly excluded; `price_per_sqft` is used only for 1st–99th percentile outlier removal and dropped immediately before modeling.
4. **Log-price target (`log1p` / `expm1`):** Real estate prices span two orders of magnitude (PKR 5 Lakh to 40+ Crore). Fitting the Decision Tree on `log1p(price)` balances relative percentage accuracy across both affordable flats and luxury DHA houses.

### Limitations to Highlight During Viva
1. **Historical 2018–19 Market Snapshot:** Predictions reflect Karachi real estate prices from **Aug 2018 – Jul 2019** prior to post-2020 PKR inflation and market shifts; values should not be treated as current market appraisals.
2. **Asking Prices vs. Final Sale Prices:** Zameen.com records seller asking prices, which typically include negotiation margins over actual closed transaction prices.
3. **Missing Structural & Micro-Location Features:** The dataset lacks property age, renovation/finishing condition, floor number (crucial for flats), corner/west-open status, phase/block sub-sector granularity, and parking/elevator amenities.
4. **Premium Outliers & Skewed Cluster Sizes:** Because Karachi luxury mansions (e.g., 1–4 Kanal DHA/Clifton/Cantt bungalows) have extreme areas and prices, K-Means with Euclidean distance produces a compact **Premium** cluster (~3.1% of listings, centroid `PKR 19.35 Crore`) and higher overall RMSE (`PKR 1.49 Crore`) relative to Median AE (`PKR 20.78 Lakh`).
5. **Single Decision Tree Variance:** A single Decision Tree provides high interpretability and fast inference, though piecewise-constant leaf predictions can exhibit step jumps near split thresholds compared to ensembles (Random Forest / Gradient Boosting).

---

## Dataset Citation
- Zameen.com Property Data (Pakistan): [https://www.kaggle.com/datasets/huzzefakhan/zameencom-property-data-pakistan](https://www.kaggle.com/datasets/huzzefakhan/zameencom-property-data-pakistan)
