import { BarChart3, Home, MapPin, Banknote } from "lucide-react";
import { formatPKR } from "../utils/formatters";

export default function InsightsPanel({ stats, loading = false }) {
  const totalListings = stats?.total_listings
    ? stats.total_listings.toLocaleString("en-US")
    : "—";
  const locationsCount = stats?.locations_count
    ? stats.locations_count.toLocaleString("en-US")
    : "—";
  const medianPrice = stats?.median_price
    ? formatPKR(stats.median_price, { compact: true })
    : "—";

  const statItems = [
    {
      icon: Home,
      value: loading ? "..." : totalListings,
      label: "Total Listings",
    },
    {
      icon: MapPin,
      value: loading ? "..." : locationsCount,
      label: "Locations",
    },
    {
      icon: Banknote,
      value: loading ? "..." : medianPrice,
      label: "Median Price",
    },
  ];

  return (
    <aside
      id="insights"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0A1F4D] via-[#0F2D6B] to-[#08193E] text-white shadow-hero border border-navy-700/60 flex flex-col justify-between h-full min-h-[340px]"
    >
      {/* Subtle Top-Right Gold Glow */}
      <div
        className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-gold-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 p-5 sm:p-6 pb-24">
        {/* Header */}
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 text-gold-400">
            <BarChart3 className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
              Karachi Property Insights
            </h2>
            <p className="text-[11px] text-blue-200/80">
              Sale listings ({stats?.data_period || "Aug 2018 - Jul 2019"})
            </p>
          </div>
        </div>

        {/* 3 Real Stat Tiles */}
        <div className="mt-6 grid grid-cols-3 gap-2.5 text-center">
          {statItems.map(({ icon: Icon, value, label }) => (
            <div
              key={label}
              className="rounded-xl bg-white/[0.07] border border-white/10 px-2 py-4 backdrop-blur-sm"
            >
              <Icon className="w-5 h-5 text-gold-400 mx-auto mb-2" />
              <div className="text-sm sm:text-base font-extrabold text-white leading-tight break-words">
                {value}
              </div>
              <div className="text-[10px] sm:text-[11px] text-blue-200/90 mt-1.5 font-medium leading-tight">
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Gold Karachi Skyline Silhouette (Mazar-e-Quaid + Cityscape) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 420 75"
          className="w-full h-full"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0 75V50H18V38H34V52H48V28H68V45H85V55H105V22H112V10L117 22H124V50H148V34H172V52H195V42H215V55H245V44C245 30 258 20 272 20C286 20 299 30 299 44V55H318V36H342V48H360V24H378V45H395V35H420V75H0Z"
            fill="#F5B800"
            fillOpacity="0.28"
          />
          <path
            d="M0 75V56H14V44H28V56H40V36H56V56H74V46H92V56H108V32H113V18L118 32H123V56H142V42H164V56H184V48H204V56H226V52L232 45H244C246 31 258 23 272 23C286 23 298 31 300 45H312L318 52V56H334V42H352V56H368V30H384V56H400V46H420V75H0Z"
            fill="#F5B800"
          />
          <path
            d="M266 75V58C266 54 272 49 272 49C272 49 278 54 278 58V75H266Z"
            fill="#0A1F4D"
          />
          <rect x="44" y="42" width="3" height="4" fill="#0A1F4D" />
          <rect x="50" y="42" width="3" height="4" fill="#0A1F4D" />
          <rect x="148" y="47" width="3" height="4" fill="#0A1F4D" />
          <rect x="155" y="47" width="3" height="4" fill="#0A1F4D" />
          <rect x="372" y="36" width="3" height="4" fill="#0A1F4D" />
          <rect x="378" y="36" width="3" height="4" fill="#0A1F4D" />
        </svg>
      </div>
    </aside>
  );
}
