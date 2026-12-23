import { motion } from "framer-motion";
import { Home, MapPin, Tag } from "lucide-react";

const FEATURE_ITEMS = [
  { icon: Home, label: "Houses and flats" },
  { icon: MapPin, label: "Area-wise prices" },
  { icon: Tag, label: "Price estimate" },
];

export default function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-navy-900 text-white"
    >
      {/* Mazar-e-Quaid Background Photo */}
      <div
        className="absolute inset-0 bg-cover bg-no-repeat bg-[position:78%_center] sm:bg-[position:75%_center]"
        style={{ backgroundImage: "url('/images/hero-mazar.jpg')" }}
        aria-hidden="true"
      />

      {/* Deep Navy Directional Gradient Overlay */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(95deg, rgba(10,31,77,0.97) 0%, rgba(10,31,77,0.92) 34%, rgba(15,45,107,0.62) 56%, rgba(15,45,107,0.16) 82%, rgba(10,31,77,0.08) 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-navy-900/55 lg:hidden"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-navy-950/60 to-transparent"
        aria-hidden="true"
      />

      {/* Hero Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-28 sm:pb-32 lg:pb-36">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Headline & Feature Badges */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7"
          >
            <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-extrabold tracking-tight leading-[1.12] drop-shadow-sm">
              <span className="block text-white">Karachi Complete Data</span>
              <span className="block mt-1">
                <span className="text-gold-500">House &amp; Flat</span>{" "}
                <span className="text-white">Sale</span>
              </span>
            </h1>

            <p className="mt-4 text-sm sm:text-base lg:text-[17px] text-blue-100/95 max-w-xl leading-relaxed font-normal">
              See what houses and flats cost across Karachi, and estimate a price
              by area, size and rooms.
            </p>

            {/* Three Feature Items */}
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5">
              {FEATURE_ITEMS.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="inline-flex items-center gap-2 text-sm font-medium text-white"
                >
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gold-500/20 border border-gold-500/40 text-gold-400">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            {/* Script Tagline */}
            <div className="mt-6 inline-block select-none">
              <p className="font-script text-3xl sm:text-[38px] font-bold text-white leading-none -rotate-2 drop-shadow">
                Your Dream Home
              </p>
              <div className="ml-8 -mt-0.5 -rotate-2">
                <p className="font-script text-3xl sm:text-[38px] font-bold text-gold-500 leading-none drop-shadow">
                  in Karachi!
                </p>
                <svg
                  viewBox="0 0 180 14"
                  className="w-40 sm:w-44 h-3.5 -mt-0.5"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 10C42 4 125 2 176 7"
                    stroke="#F5B800"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </motion.div>

          {/* Center-Right Brush-Style "Karachi Pakistan" Sticker */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, rotate: -8 }}
            animate={{ opacity: 1, scale: 1, rotate: -5 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="hidden lg:flex lg:col-span-5 justify-start pt-4 pl-2"
          >
            <div className="relative inline-flex flex-col items-center justify-center px-9 py-5 select-none">
              <svg
                viewBox="0 0 280 120"
                className="absolute inset-0 w-full h-full drop-shadow-xl"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M16 26 C40 12, 130 6, 252 14 L268 24 L256 44 L274 58 L254 88 C210 102, 100 108, 22 104 L6 90 L18 68 L4 52 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.96"
                />
              </svg>

              <div className="relative z-10 text-center leading-none">
                <span className="block font-script text-[44px] font-bold text-navy-900 tracking-tight">
                  Karachi
                </span>
                <span className="block font-serifItalic italic text-xl font-bold text-navy-800 -mt-1.5">
                  Pakistan
                </span>
                <svg
                  viewBox="0 0 130 12"
                  className="w-28 h-3 mx-auto mt-0.5"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 8C38 3 92 2 124 6"
                    stroke="#F5B800"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
