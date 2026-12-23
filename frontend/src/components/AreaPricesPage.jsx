import { motion } from "framer-motion";

const FALLBACK_AREA_PRICES = [
  { location: "DHA Defence", area: "DHA Defence", house_formatted: "PKR 10.25 crore", flat_formatted: "PKR 1.25 crore" },
  { location: "Bahria Town Karachi", area: "Bahria Town Karachi", house_formatted: "PKR 1.4 crore", flat_formatted: "PKR 71.5 lakh" },
  { location: "Gulistan-e-Jauhar", area: "Gulistan-e-Jauhar", house_formatted: "PKR 3 crore", flat_formatted: "PKR 72 lakh" },
  { location: "Gulshan-e-Iqbal Town", area: "Gulshan-e-Iqbal", house_formatted: "PKR 4.25 crore", flat_formatted: "PKR 90 lakh" },
  { location: "North Nazimabad", area: "North Nazimabad", house_formatted: "PKR 4 crore", flat_formatted: "PKR 70 lakh" },
  { location: "Scheme 33", area: "Scheme 33", house_formatted: "PKR 1.7 crore", flat_formatted: "PKR 60 lakh" },
  { location: "North Karachi", area: "North Karachi", house_formatted: "PKR 1.49 crore", flat_formatted: "PKR 38 lakh" },
  { location: "Gadap Town", area: "Gadap Town", house_formatted: "PKR 90 lakh", flat_formatted: "PKR 33 lakh" },
];

export default function AreaPricesPage({ areaPrices = [], onPickArea }) {
  const rows = areaPrices && areaPrices.length > 0 ? areaPrices : FALLBACK_AREA_PRICES;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12"
    >
      <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
        What homes cost, area by area
      </h1>
      <p className="mt-2 text-sm sm:text-base text-slate-600">
        Typical (median) asking prices from 2018–19 sale listings. Today&apos;s
        prices may be very different.
      </p>

      <div className="mt-6 bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-navy-900 text-white text-xs sm:text-sm font-bold">
                <th className="py-4 px-5 sm:px-6">Area</th>
                <th className="py-4 px-5 sm:px-6">House</th>
                <th className="py-4 px-5 sm:px-6">Flat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rows.map((row) => (
                <tr
                  key={row.area}
                  onClick={() => onPickArea && onPickArea(row.location || row.area)}
                  className="hover:bg-blue-50/50 transition-colors cursor-pointer"
                  title="Click to estimate a home in this area"
                >
                  <td className="py-4 px-5 sm:px-6 font-bold text-navy-900">
                    {row.area}
                  </td>
                  <td className="py-4 px-5 sm:px-6 text-slate-700 font-medium">
                    {row.house_formatted}
                  </td>
                  <td className="py-4 px-5 sm:px-6 text-slate-700 font-medium">
                    {row.flat_formatted}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.section>
  );
}
