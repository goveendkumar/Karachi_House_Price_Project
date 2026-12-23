import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Info,
  Loader2,
  MapPin,
  Maximize2,
  BedDouble,
  Bath,
  Home,
  Building2,
} from "lucide-react";
import SegmentBadge from "./SegmentBadge";
import { formatExactPKR, formatPKR, formatSqft } from "../utils/formatters";

function computeMeterPosition(price, segment, segmentRanges) {
  const segBand = {
    Affordable: [4, 30],
    "Mid-Range": [37, 63],
    Premium: [70, 96],
  }[segment] || [37, 63];

  const info = segmentRanges && segmentRanges[segment];
  if (!info) return (segBand[0] + segBand[1]) / 2;

  const low = info.p10 ?? info.min ?? 0;
  const high = info.p90 ?? info.max ?? low + 1;
  const span = Math.max(high - low, 1);
  const ratio = Math.max(0, Math.min(1, (price - low) / span));
  return segBand[0] + ratio * (segBand[1] - segBand[0]);
}

export default function ResultCard({
  loading,
  error,
  result,
  lastQuery,
  comparedListingPrice = null,
  segmentRanges = null,
}) {
  if (!loading && !error && !result) return null;

  const meterPercent = result
    ? computeMeterPosition(result.price, result.segment, segmentRanges)
    : 50;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5">
      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left"
          >
            <div className="w-12 h-12 rounded-2xl bg-navy-900 text-gold-500 flex items-center justify-center shadow-md">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">
                Estimating property price...
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Comparing area, size, and room counts across Karachi listings
              </p>
            </div>
          </motion.div>
        )}

        {!loading && error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-rose-50 border border-rose-200 rounded-2xl p-5 shadow-sm flex items-start gap-3.5"
          >
            <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-900">
                Estimate Could Not Be Completed
              </h3>
              <p className="text-sm text-rose-700 mt-1">{error}</p>
            </div>
          </motion.div>
        )}

        {!loading && !error && result && (
          <motion.div
            key={`${result.price}-${result.segment}`}
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden"
          >
            {/* Top Property Recap Bar */}
            {lastQuery && (
              <div className="bg-gradient-to-r from-navy-900 to-navy-800 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-gold-400">
                    {lastQuery.property_type === "Flat" ? (
                      <Building2 className="w-3.5 h-3.5" />
                    ) : (
                      <Home className="w-3.5 h-3.5" />
                    )}
                    {lastQuery.property_type}
                  </span>
                  <span className="inline-flex items-center gap-1 text-blue-100">
                    <MapPin className="w-3.5 h-3.5 text-gold-400" />
                    {lastQuery.location}, Karachi
                  </span>
                  <span className="inline-flex items-center gap-1 text-blue-100">
                    <Maximize2 className="w-3.5 h-3.5 text-gold-400" />
                    {formatSqft(lastQuery.area_sqft)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-blue-100">
                    <BedDouble className="w-3.5 h-3.5 text-gold-400" />
                    {lastQuery.bedrooms === 0 ? "Auto Beds" : `${lastQuery.bedrooms} Beds`}
                  </span>
                  <span className="inline-flex items-center gap-1 text-blue-100">
                    <Bath className="w-3.5 h-3.5 text-gold-400" />
                    {lastQuery.baths === 0 ? "Auto Baths" : `${lastQuery.baths} Baths`}
                  </span>
                </div>

                {comparedListingPrice && (
                  <span className="px-2.5 py-1 rounded-lg bg-white/10 text-blue-100 font-medium">
                    Original Zameen Ask:{" "}
                    <strong className="text-gold-400">
                      {formatPKR(comparedListingPrice)}
                    </strong>
                  </span>
                )}
              </div>
            )}

            {/* Main Estimate Body */}
            <div className="p-5 sm:p-7">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Left: Estimated Asking Price */}
                <div className="lg:col-span-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Estimated Asking Price
                  </p>
                  <div className="mt-1.5 flex items-baseline flex-wrap gap-x-3 gap-y-1">
                    <span className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
                      {result.price_formatted || formatPKR(result.price)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
                    {formatExactPKR(result.price)}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <SegmentBadge segment={result.segment} size="lg" />
                  </div>
                </div>

                {/* Right: Market Tier Spectrum Meter */}
                <div className="lg:col-span-7 bg-slate-50/90 rounded-2xl p-4 sm:p-5 border border-slate-200/80">
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy-900">
                      Where It Sits In The Market
                    </span>
                    {result.segment_range && (
                      <span className="text-xs text-slate-500 font-medium">
                        {result.segment} Tier Range:{" "}
                        <strong className="text-slate-700">
                          {formatPKR(result.segment_range.min, { compact: true })} –{" "}
                          {formatPKR(result.segment_range.max, { compact: true })}
                        </strong>
                      </span>
                    )}
                  </div>

                  <div className="relative pt-6 pb-2">
                    <motion.div
                      initial={{ left: "0%" }}
                      animate={{ left: `${meterPercent}%` }}
                      transition={{ type: "spring", stiffness: 120, damping: 18 }}
                      className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
                    >
                      <span className="px-2 py-0.5 rounded-md bg-navy-900 text-gold-400 text-[10px] font-bold shadow whitespace-nowrap">
                        {formatPKR(result.price, { compact: true })}
                      </span>
                      <span className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-navy-900" />
                    </motion.div>

                    <div className="h-3.5 w-full rounded-full overflow-hidden flex shadow-inner bg-slate-200">
                      <div className="w-1/3 bg-gradient-to-r from-emerald-400 to-emerald-500" />
                      <div className="w-1/3 bg-gradient-to-r from-amber-400 to-amber-500 border-x border-white/60" />
                      <div className="w-1/3 bg-gradient-to-r from-purple-500 to-purple-700" />
                    </div>

                    <motion.div
                      initial={{ left: "0%" }}
                      animate={{ left: `${meterPercent}%` }}
                      transition={{ type: "spring", stiffness: 120, damping: 18 }}
                      className="absolute top-[25px] -translate-x-1/2 w-5 h-5 rounded-full bg-white border-[3px] border-navy-900 shadow-md"
                    />
                  </div>

                  <div className="grid grid-cols-3 text-center mt-2 text-xs">
                    <div className="text-left">
                      <span className="font-bold text-emerald-700 block">
                        Affordable
                      </span>
                      {segmentRanges?.Affordable && (
                        <span className="text-[11px] text-slate-500">
                          Med. {formatPKR(segmentRanges.Affordable.median, { compact: true })}
                        </span>
                      )}
                    </div>
                    <div className="text-center">
                      <span className="font-bold text-amber-700 block">
                        Mid-Range
                      </span>
                      {segmentRanges?.["Mid-Range"] && (
                        <span className="text-[11px] text-slate-500">
                          Med. {formatPKR(segmentRanges["Mid-Range"].median, { compact: true })}
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-purple-700 block">
                        Premium
                      </span>
                      {segmentRanges?.Premium && (
                        <span className="text-[11px] text-slate-500">
                          Med. {formatPKR(segmentRanges.Premium.median, { compact: true })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-600 bg-amber-50/70 border border-amber-200/70 rounded-xl px-4 py-3">
                <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p>
                  <strong className="text-amber-900">Disclaimer:</strong>{" "}
                  {result.disclaimer ||
                    "Based on 2018-19 Zameen.com listings. Not a certified valuation."}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
