import { motion } from "framer-motion";
import { MapPin, BedDouble, Bath, Maximize2, Sparkles } from "lucide-react";
import SegmentBadge from "./SegmentBadge";
import {
  buildListingTitle,
  formatPKR,
  formatSqft,
} from "../utils/formatters";

const HOUSE_IMAGES = ["/images/house-dha.jpg", "/images/house-family.jpg"];
const FLAT_IMAGE = "/images/flat-modern.jpg";

export default function FeaturedCard({ listing, index = 0, onPredictThis }) {
  const imageSrc =
    listing.type === "Flat"
      ? FLAT_IMAGE
      : HOUSE_IMAGES[index % HOUSE_IMAGES.length];

  const title = buildListingTitle(listing);
  const priceTag =
    listing.listed_price_formatted || formatPKR(listing.listed_price);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      className="group bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col"
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        <img
          src={imageSrc}
          alt={`${title} in ${listing.location}, Karachi`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/45 via-transparent to-navy-950/20" />

        <span className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-navy-900/95 text-white text-[11px] font-bold tracking-wide shadow">
          For Sale
        </span>

        <div className="absolute top-3 right-3">
          <SegmentBadge segment={listing.segment} size="sm" variant="solid" showIcon={false} />
        </div>

        <div className="absolute bottom-2.5 left-3 px-3 py-1 rounded-lg bg-gold-500 text-navy-950 text-sm font-extrabold shadow-md">
          {priceTag}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-[15px] font-bold text-navy-900 leading-snug line-clamp-1">
            {title}
          </h3>
          <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-navy-700 flex-shrink-0" />
            <span className="truncate">{listing.location}, Karachi</span>
          </p>

          <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1" title="Bedrooms">
              <BedDouble className="w-3.5 h-3.5 text-navy-700" />
              {listing.bedrooms}
            </span>
            <span className="inline-flex items-center gap-1" title="Bathrooms">
              <Bath className="w-3.5 h-3.5 text-navy-700" />
              {listing.baths}
            </span>
            <span className="inline-flex items-center gap-1" title="Area">
              <Maximize2 className="w-3.5 h-3.5 text-navy-700" />
              {formatSqft(listing.area_sqft)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPredictThis(listing)}
          className="mt-4 w-full py-2 px-3 rounded-xl border border-navy-900/20 bg-slate-50 hover:bg-navy-900 hover:text-white hover:border-navy-900 text-navy-900 text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-gold-600 group-hover:text-gold-400" />
          <span>Estimate this</span>
        </button>
      </div>
    </motion.article>
  );
}
