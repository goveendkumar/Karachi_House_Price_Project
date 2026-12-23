import { motion } from "framer-motion";
import { Home, Building2, ArrowRight } from "lucide-react";

export default function CategoryCards({
  selectedType,
  onSelectType,
  houseCount = null,
  flatCount = null,
}) {
  const categories = [
    {
      type: "House",
      title: "Houses",
      subtitle: houseCount
        ? `${houseCount.toLocaleString("en-US")} listings`
        : "Karachi residential houses",
      image: "/images/house-dha.jpg",
      icon: Home,
    },
    {
      type: "Flat",
      title: "Flats",
      subtitle: flatCount
        ? `${flatCount.toLocaleString("en-US")} listings`
        : "Karachi apartments & flats",
      image: "/images/flat-modern.jpg",
      icon: Building2,
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {categories.map(({ type, title, subtitle, image, icon: Icon }) => {
          const isSelected = selectedType === type;
          return (
            <motion.button
              key={type}
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onSelectType(type)}
              className={`group text-left bg-white rounded-2xl p-3 sm:p-3.5 shadow-card border transition-all duration-200 ${
                isSelected
                  ? "border-gold-500 ring-2 ring-gold-500/30"
                  : "border-slate-200/80 hover:border-navy-700/40"
              }`}
            >
              <div className="relative h-36 sm:h-44 w-full rounded-xl overflow-hidden bg-slate-100">
                <img
                  src={image}
                  alt={`Karachi ${title}`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/35 via-transparent to-transparent" />
                {isSelected && (
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-gold-500 text-navy-950 text-[11px] font-bold shadow">
                    Selected in Form
                  </span>
                )}
              </div>

              <div className="mt-3 px-1 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-navy-900/10 text-navy-900 group-hover:bg-navy-900 group-hover:text-gold-400 transition-colors flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-navy-900 leading-tight">
                      {title}
                    </h2>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {subtitle}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-navy-800 group-hover:text-gold-600 transition-colors whitespace-nowrap flex-shrink-0">
                  <span>View Listings</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
