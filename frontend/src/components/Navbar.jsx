import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Home, MapPin, Info, Mail, Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "#home", icon: Home },
  { id: "areas", label: "Area Prices", href: "#areas", icon: MapPin },
  { id: "about", label: "About", href: "#about", icon: Info },
  { id: "contact", label: "Contact", href: "#contact", icon: Mail },
];

export default function Navbar({ activePage, onNavigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (e, id) => {
    e.preventDefault();
    setMobileOpen(false);
    if (onNavigate) onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-50 bg-gradient-to-r from-[#071638] via-[#0A1F4D] to-[#0F2D6B] border-b border-white/10 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px]">
          {/* Brand Logo + Subtitle */}
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, "home")}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center">
              <svg
                viewBox="0 0 64 56"
                className="w-11 h-10 drop-shadow-sm transition-transform duration-200 group-hover:scale-105"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M6 28L32 7L58 28"
                  stroke="#F5B800"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M44 12V19"
                  stroke="#F5B800"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M12 31L32 15L52 31"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M17 31V48H47V31" fill="#FFFFFF" />
                <rect x="26" y="34" width="5" height="5" rx="0.8" fill="#0A1F4D" />
                <rect x="33" y="34" width="5" height="5" rx="0.8" fill="#0A1F4D" />
                <rect x="26" y="41" width="5" height="5" rx="0.8" fill="#0A1F4D" />
                <rect x="33" y="41" width="5" height="5" rx="0.8" fill="#0A1F4D" />
              </svg>
            </div>

            <div className="leading-tight">
              <div className="text-xl sm:text-[22px] font-extrabold text-white tracking-tight">
                Karachi
              </div>
              <div className="text-xs sm:text-[13px] font-bold text-gold-500 -mt-0.5 tracking-wide">
                Complete Data
              </div>
            </div>

            <div className="hidden md:flex items-center gap-3 pl-2">
              <span className="h-9 w-px bg-white/25" />
              <div className="leading-tight">
                <div className="font-serifItalic italic text-white text-[15px] font-semibold tracking-wide">
                  House &bull; Flat &bull; Sale
                </div>
                <div className="text-[11px] text-blue-200/90 font-normal">
                  Find Your Dream Property in Karachi
                </div>
              </div>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
              const isActive = activePage === id;
              return (
                <a
                  key={id}
                  href={href}
                  onClick={(e) => handleNavClick(e, id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-gold-500 text-navy-900 shadow-md shadow-gold-500/25 ring-2 ring-gold-400/60"
                      : "text-white/90 hover:text-gold-400 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </a>
              );
            })}
          </nav>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-xl text-white hover:bg-white/10 transition-colors"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden bg-navy-950/95 border-t border-white/10"
          >
            <div className="px-4 py-3 space-y-1.5">
              <div className="pb-2 mb-2 border-b border-white/10">
                <p className="font-serifItalic italic text-white text-sm">
                  House &bull; Flat &bull; Sale
                </p>
                <p className="text-xs text-blue-200/80">
                  Find Your Dream Property in Karachi
                </p>
              </div>
              {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
                const isActive = activePage === id;
                return (
                  <a
                    key={id}
                    href={href}
                    onClick={(e) => handleNavClick(e, id)}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-gold-500 text-navy-900"
                        : "text-white/90 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </a>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
