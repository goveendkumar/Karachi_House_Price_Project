import { useState, useEffect, useCallback } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import PredictForm from "./components/PredictForm";
import ResultCard from "./components/ResultCard";
import CategoryCards from "./components/CategoryCards";
import FeaturedCard from "./components/FeaturedCard";
import InsightsPanel from "./components/InsightsPanel";
import AreaPricesPage from "./components/AreaPricesPage";
import AboutPage from "./components/AboutPage";
import ContactPage from "./components/ContactPage";
import Footer from "./components/Footer";
import {
  fetchLocations,
  fetchStats,
  fetchFeatured,
  predictProperty,
} from "./api";

const VALID_PAGES = new Set(["home", "areas", "about", "contact"]);

function pageFromHash() {
  const hash = (window.location.hash || "#home").replace(/^#/, "").toLowerCase();
  return VALID_PAGES.has(hash) ? hash : "home";
}

export default function App() {
  const [activePage, setActivePage] = useState(() => pageFromHash());

  // Sync with browser back/forward hash navigation
  useEffect(() => {
    const onHashChange = () => {
      setActivePage(pageFromHash());
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigateTo = useCallback((page) => {
    const target = VALID_PAGES.has(page) ? page : "home";
    setActivePage(target);
    if (window.location.hash !== `#${target}`) {
      window.history.pushState(null, "", `#${target}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Data fetched from Flask API
  const [locations, setLocations] = useState([]);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [featured, setFeatured] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [apiBannerError, setApiBannerError] = useState("");

  // Prediction form state
  const [formValues, setFormValues] = useState({
    location: "DHA Defence",
    propertyType: "House",
    areaValue: "2178",
    areaUnit: "sqft",
    bedrooms: 4,
    baths: 4,
  });
  const [highlightPulse, setHighlightPulse] = useState(false);

  // Prediction result state
  const [predicting, setPredicting] = useState(false);
  const [predictError, setPredictError] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [lastQuery, setLastQuery] = useState(null);
  const [comparedListingPrice, setComparedListingPrice] = useState(null);

  const loadFeatured = useCallback(async (typeFilter = "") => {
    setFeaturedLoading(true);
    try {
      const data = await fetchFeatured(typeFilter);
      setFeatured(Array.isArray(data) ? data : []);
    } catch (err) {
      setApiBannerError(err.message);
    } finally {
      setFeaturedLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      setApiBannerError("");
      try {
        const [locsData, statsData, featData] = await Promise.all([
          fetchLocations(),
          fetchStats(),
          fetchFeatured(),
        ]);

        if (!active) return;

        if (Array.isArray(locsData)) {
          setLocations(locsData);
          if (locsData.length > 0 && !locsData.includes("DHA Defence")) {
            setFormValues((prev) => ({ ...prev, location: locsData[0] }));
          }
        }
        setStats(statsData);
        setFeatured(Array.isArray(featData) ? featData : []);
      } catch (err) {
        if (active) setApiBannerError(err.message);
      } finally {
        if (active) {
          setLocationsLoading(false);
          setStatsLoading(false);
          setFeaturedLoading(false);
        }
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const triggerHighlight = () => {
    setHighlightPulse(true);
    window.setTimeout(() => setHighlightPulse(false), 1200);
  };

  const scrollToPredictForm = () => {
    const el = document.getElementById("predict-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handlePredict = async (payload, originalListedPrice = null) => {
    setPredicting(true);
    setPredictError("");
    setLastQuery(payload);
    setComparedListingPrice(originalListedPrice);

    try {
      const res = await predictProperty(payload);
      setPrediction(res);
    } catch (err) {
      setPrediction(null);
      setPredictError(err.message || "Unable to complete estimate.");
    } finally {
      setPredicting(false);
    }
  };

  const handleSelectCategory = (type) => {
    setFormValues((prev) => ({ ...prev, propertyType: type }));
    scrollToPredictForm();
    triggerHighlight();
  };

  const handlePredictFeatured = (listing) => {
    const nextValues = {
      location: listing.location,
      propertyType: listing.type,
      areaValue: String(Math.round(listing.area_sqft)),
      areaUnit: "sqft",
      bedrooms: listing.bedrooms,
      baths: listing.baths,
    };
    setFormValues(nextValues);
    scrollToPredictForm();
    triggerHighlight();
    handlePredict(
      {
        location: listing.location,
        property_type: listing.type,
        area_sqft: Number(listing.area_sqft),
        bedrooms: Number(listing.bedrooms),
        baths: Number(listing.baths),
      },
      listing.listed_price
    );
  };

  const handlePickAreaFromTable = (locationName) => {
    if (locations.length === 0 || locations.includes(locationName)) {
      setFormValues((prev) => ({ ...prev, location: locationName }));
    }
    navigateTo("home");
    window.setTimeout(() => {
      scrollToPredictForm();
      triggerHighlight();
    }, 120);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FC]">
      <Navbar activePage={activePage} onNavigate={navigateTo} />

      <main className="flex-1">
        {activePage === "home" && (
          <>
            <Hero />

            <PredictForm
              locations={locations}
              locationsLoading={locationsLoading}
              formValues={formValues}
              onChange={setFormValues}
              onSubmit={(payload) => handlePredict(payload, null)}
              isSubmitting={predicting}
              highlightPulse={highlightPulse}
            />

            {apiBannerError && (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-center gap-2.5 shadow-sm">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>{apiBannerError}</span>
                </div>
              </div>
            )}

            <ResultCard
              loading={predicting}
              error={predictError}
              result={prediction}
              lastQuery={lastQuery}
              comparedListingPrice={comparedListingPrice}
              segmentRanges={stats?.segment_ranges || null}
            />

            <CategoryCards
              selectedType={formValues.propertyType}
              onSelectType={handleSelectCategory}
              houseCount={stats?.house_count}
              flatCount={stats?.flat_count}
            />

            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 sm:mt-12">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                <div className="xl:col-span-8 flex flex-col">
                  <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="w-1.5 h-7 rounded-full bg-navy-900" />
                      <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
                        Featured Properties
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => loadFeatured()}
                      disabled={featuredLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-navy-950 text-xs sm:text-sm font-bold shadow-sm transition-colors"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${featuredLoading ? "animate-spin" : ""}`}
                      />
                      <span>Refresh Listings</span>
                    </button>
                  </div>

                  {featuredLoading && featured.length === 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
                      {[0, 1, 2].map((skeleton) => (
                        <div
                          key={skeleton}
                          className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden animate-pulse"
                        >
                          <div className="h-44 bg-slate-200" />
                          <div className="p-4 space-y-3">
                            <div className="h-4 bg-slate-200 rounded w-3/4" />
                            <div className="h-3 bg-slate-100 rounded w-1/2" />
                            <div className="h-8 bg-slate-100 rounded-xl w-full mt-4" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : featured.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 flex-1 flex items-center justify-center">
                      Start the Flask backend to load real featured Karachi listings.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
                      {featured.map((listing, idx) => (
                        <FeaturedCard
                          key={`${listing.location}-${listing.area_sqft}-${listing.listed_price}-${idx}`}
                          listing={listing}
                          index={idx}
                          onPredictThis={handlePredictFeatured}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="xl:col-span-4">
                  <InsightsPanel stats={stats} loading={statsLoading} />
                </div>
              </div>
            </section>
          </>
        )}

        {activePage === "areas" && (
          <AreaPricesPage
            areaPrices={stats?.area_prices || []}
            onPickArea={handlePickAreaFromTable}
          />
        )}

        {activePage === "about" && <AboutPage />}

        {activePage === "contact" && <ContactPage />}
      </main>

      <Footer />
    </div>
  );
}
