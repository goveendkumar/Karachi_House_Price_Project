import { useState, useRef, useEffect, useMemo } from "react";
import {
  MapPin,
  Home,
  Building2,
  Maximize2,
  BedDouble,
  Bath,
  Search,
  ChevronDown,
  X,
  Minus,
  Plus,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  SQFT_PER_MARLA,
  marlaToSqft,
  sqftToMarla,
} from "../utils/formatters";

export default function PredictForm({
  locations = [],
  locationsLoading = false,
  formValues,
  onChange,
  onSubmit,
  isSubmitting = false,
  highlightPulse = false,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [errors, setErrors] = useState({});
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const filteredLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter((loc) => loc.toLowerCase().includes(q));
  }, [locations, locationQuery]);

  const updateField = (field, value) => {
    onChange({ ...formValues, [field]: value });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleUnitToggle = (nextUnit) => {
    if (nextUnit === formValues.areaUnit) return;
    const rawNum = parseFloat(formValues.areaValue);
    let converted = formValues.areaValue;
    if (!Number.isNaN(rawNum) && rawNum > 0) {
      converted =
        nextUnit === "marla"
          ? Number(sqftToMarla(rawNum).toFixed(2)).toString()
          : Math.round(marlaToSqft(rawNum)).toString();
    }
    onChange({
      ...formValues,
      areaUnit: nextUnit,
      areaValue: converted,
    });
    if (errors.area) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.area;
        return next;
      });
    }
  };

  const handleStep = (field, delta) => {
    const current = Number(formValues[field]) || 0;
    const next = Math.max(0, Math.min(15, current + delta));
    updateField(field, next);
  };

  const areaSqftNumeric = useMemo(() => {
    const num = parseFloat(formValues.areaValue);
    if (Number.isNaN(num)) return NaN;
    return formValues.areaUnit === "marla" ? marlaToSqft(num) : num;
  }, [formValues.areaValue, formValues.areaUnit]);

  const validateAndSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!formValues.location || !formValues.location.trim()) {
      nextErrors.location = "Please select a Karachi location.";
    } else if (
      locations.length > 0 &&
      !locations.includes(formValues.location)
    ) {
      nextErrors.location = "Please choose a valid location from the list.";
    }

    if (!["House", "Flat"].includes(formValues.propertyType)) {
      nextErrors.propertyType = "Choose either House or Flat.";
    }

    if (Number.isNaN(areaSqftNumeric)) {
      nextErrors.area = "Enter a valid area.";
    } else if (areaSqftNumeric < 100 || areaSqftNumeric > 50000) {
      nextErrors.area =
        formValues.areaUnit === "marla"
          ? "Area must equal 100 – 50,000 sq.ft. (approx. 0.37 – 183.6 Marla)."
          : "Area must be between 100 and 50,000 sq.ft.";
    }

    if (formValues.bedrooms < 0 || formValues.bedrooms > 15) {
      nextErrors.bedrooms = "Bedrooms must be between 0 and 15.";
    }

    if (formValues.baths < 0 || formValues.baths > 15) {
      nextErrors.baths = "Bathrooms must be between 0 and 15.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      location: formValues.location,
      property_type: formValues.propertyType,
      area_sqft: Number(areaSqftNumeric.toFixed(2)),
      bedrooms: Number(formValues.bedrooms),
      baths: Number(formValues.baths),
    });
  };

  const areaHelperText = useMemo(() => {
    const num = parseFloat(formValues.areaValue);
    if (Number.isNaN(num) || num <= 0) return `1 Marla = ${SQFT_PER_MARLA} Sq.Ft.`;
    if (formValues.areaUnit === "marla") {
      return `≈ ${Math.round(marlaToSqft(num)).toLocaleString("en-US")} Sq.Ft.`;
    }
    return `≈ ${sqftToMarla(num).toFixed(2)} Marla`;
  }, [formValues.areaValue, formValues.areaUnit]);

  return (
    <section
      id="predict-section"
      className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 sm:-mt-24"
    >
      {/* Top-Left Attached Folder Tab ("Predict Price") */}
      <div className="flex items-end">
        <div className="inline-flex bg-white/95 backdrop-blur rounded-t-2xl p-1.5 shadow-sm border border-b-0 border-slate-200/80">
          <div className="inline-flex items-center gap-2 bg-navy-900 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm">
            <Home className="w-4 h-4 text-gold-500" />
            <span>Predict Price</span>
          </div>
        </div>
      </div>

      {/* Main Overlapping White Form Card */}
      <form
        onSubmit={validateAndSubmit}
        noValidate
        className={`bg-white rounded-2xl rounded-tl-none shadow-hero border transition-all duration-300 p-4 sm:p-6 ${
          highlightPulse
            ? "border-gold-500 ring-4 ring-gold-500/25"
            : "border-slate-200/80"
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 items-start">
          {/* 1. Searchable Location Dropdown */}
          <div className="lg:col-span-3 relative" ref={dropdownRef}>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Location (Karachi)
            </label>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className={`w-full flex items-center justify-between gap-2 h-12 px-3.5 rounded-xl border bg-slate-50/70 hover:bg-white text-left text-sm transition-colors ${
                errors.location
                  ? "border-rose-400 ring-2 ring-rose-100"
                  : dropdownOpen
                  ? "border-navy-700 ring-2 ring-navy-700/15 bg-white"
                  : "border-slate-200"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-navy-800 flex-shrink-0" />
                <span
                  className={`truncate ${
                    formValues.location
                      ? "text-slate-800 font-medium"
                      : "text-slate-400"
                  }`}
                >
                  {locationsLoading
                    ? "Loading locations..."
                    : formValues.location || "Select Location"}
                </span>
              </span>
              <span className="flex items-center gap-1 flex-shrink-0">
                {formValues.location && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateField("location", "");
                      setLocationQuery("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.stopPropagation();
                        updateField("location", "");
                        setLocationQuery("");
                      }
                    }}
                    className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
                    aria-label="Clear selected location"
                  >
                    <X className="w-3.5 h-3.5" />
                  </span>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    dropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </span>
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 z-40 overflow-hidden">
                <div className="p-2 border-b border-slate-100 bg-slate-50">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder="Search 190+ Karachi areas..."
                      autoFocus
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-navy-700"
                    />
                  </div>
                </div>
                <ul className="max-h-56 overflow-y-auto custom-scrollbar py-1">
                  {filteredLocations.length === 0 ? (
                    <li className="px-3.5 py-3 text-xs text-slate-400 text-center">
                      No matching location found.
                    </li>
                  ) : (
                    filteredLocations.map((loc) => {
                      const selected = loc === formValues.location;
                      return (
                        <li key={loc}>
                          <button
                            type="button"
                            onClick={() => {
                              updateField("location", loc);
                              setDropdownOpen(false);
                              setLocationQuery("");
                            }}
                            className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm flex items-center justify-between transition-colors ${
                              selected
                                ? "bg-navy-900 text-white font-semibold"
                                : "text-slate-700 hover:bg-blue-50"
                            }`}
                          >
                            <span className="truncate">{loc}</span>
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-gold-500 flex-shrink-0 ml-2" />
                            )}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            )}
            {errors.location && (
              <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{errors.location}</span>
              </p>
            )}
          </div>

          {/* 2. House / Flat Select */}
          <div className="lg:col-span-2">
            <label
              htmlFor="property-type-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              House / Flat
            </label>
            <div className="relative">
              {formValues.propertyType === "Flat" ? (
                <Building2 className="w-4 h-4 text-navy-800 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              ) : (
                <Home className="w-4 h-4 text-navy-800 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
              <select
                id="property-type-select"
                value={formValues.propertyType}
                onChange={(e) => updateField("propertyType", e.target.value)}
                className="w-full h-12 pl-10 pr-8 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white text-sm font-medium text-slate-800 appearance-none focus:outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15 focus:bg-white transition-colors cursor-pointer"
              >
                <option value="House">House</option>
                <option value="Flat">Flat</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 3. Area Size with Sq.Ft. / Marla Switch */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="area-input"
                className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Area Size
              </label>
              <div
                className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200"
                role="group"
                aria-label="Area unit toggle"
              >
                <button
                  type="button"
                  onClick={() => handleUnitToggle("sqft")}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${
                    formValues.areaUnit === "sqft"
                      ? "bg-navy-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  Sq.Ft.
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitToggle("marla")}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${
                    formValues.areaUnit === "marla"
                      ? "bg-navy-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  Marla
                </button>
              </div>
            </div>

            <div className="relative">
              <Maximize2 className="w-4 h-4 text-navy-800 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="area-input"
                type="number"
                step="any"
                min="0"
                value={formValues.areaValue}
                onChange={(e) => updateField("areaValue", e.target.value)}
                placeholder={formValues.areaUnit === "marla" ? "e.g. 5" : "e.g. 1250"}
                className={`w-full h-12 pl-10 pr-16 rounded-xl border bg-slate-50/70 hover:bg-white text-sm font-medium text-slate-800 focus:outline-none focus:bg-white transition-colors ${
                  errors.area
                    ? "border-rose-400 ring-2 ring-rose-100"
                    : "border-slate-200 focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15"
                }`}
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                {formValues.areaUnit === "marla" ? "Marla" : "Sq.Ft."}
              </span>
            </div>

            {errors.area ? (
              <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{errors.area}</span>
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400">{areaHelperText}</p>
            )}
          </div>

          {/* 4. Beds & Baths Steppers */}
          <div className="lg:col-span-2 grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Beds
              </label>
              <div className="flex items-center justify-between h-12 px-1.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => handleStep("bedrooms", -1)}
                  disabled={formValues.bedrooms <= 0}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-navy-900 hover:bg-slate-200/80 disabled:opacity-35 transition-colors"
                  aria-label="Decrease bedrooms"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="flex flex-col items-center leading-none">
                  <span className="text-sm font-bold text-slate-800 flex items-center gap-1">
                    <BedDouble className="w-3.5 h-3.5 text-navy-700 hidden xl:inline" />
                    {formValues.bedrooms}
                  </span>
                  {formValues.bedrooms === 0 && (
                    <span className="text-[9px] text-slate-400 mt-0.5">Auto</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleStep("bedrooms", 1)}
                  disabled={formValues.bedrooms >= 15}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-navy-900 hover:bg-slate-200/80 disabled:opacity-35 transition-colors"
                  aria-label="Increase bedrooms"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Baths
              </label>
              <div className="flex items-center justify-between h-12 px-1.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => handleStep("baths", -1)}
                  disabled={formValues.baths <= 0}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-navy-900 hover:bg-slate-200/80 disabled:opacity-35 transition-colors"
                  aria-label="Decrease bathrooms"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="flex flex-col items-center leading-none">
                  <span className="text-sm font-bold text-slate-800 flex items-center gap-1">
                    <Bath className="w-3.5 h-3.5 text-navy-700 hidden xl:inline" />
                    {formValues.baths}
                  </span>
                  {formValues.baths === 0 && (
                    <span className="text-[9px] text-slate-400 mt-0.5">Auto</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleStep("baths", 1)}
                  disabled={formValues.baths >= 15}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-navy-900 hover:bg-slate-200/80 disabled:opacity-35 transition-colors"
                  aria-label="Increase bathrooms"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 5. Gold Predict Button */}
          <div className="lg:col-span-2 md:col-span-2 lg:pt-[22px]">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 px-5 rounded-xl bg-gold-500 hover:bg-gold-600 active:scale-[0.99] disabled:opacity-65 text-navy-950 font-bold text-sm shadow-md shadow-gold-500/30 transition-all inline-flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Estimating...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 stroke-[2.5]" />
                  <span>Predict</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
