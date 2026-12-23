import { motion } from "framer-motion";

const BUYER_TIPS = [
  {
    title: "Check the papers",
    body: "Ask for the title documents and have them verified with the relevant authority before paying any token money.",
  },
  {
    title: "Visit more than once",
    body: "See the area at different times of day. Ask neighbours about water, gas, electricity and drainage.",
  },
  {
    title: "Compare similar homes",
    body: "Look at several homes of the same size in the same area before you decide on an offer.",
  },
  {
    title: "Count the extra costs",
    body: "Keep money aside for transfer fees, taxes, agent commission and repairs.",
  },
];

export default function AboutPage() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
    >
      <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
        About this website
      </h1>

      <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
        This website helps you get a rough idea of house and flat prices in
        Karachi. Choose an area, size and number of rooms to see an estimated
        asking price.
      </p>

      <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
        The estimates come from 2018–19 sale listings, so current prices may be
        very different. Condition, age of the building, floor and exact street
        are not included.
      </p>

      <h2 className="mt-10 text-lg sm:text-xl font-extrabold text-navy-900">
        Before you buy
      </h2>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {BUYER_TIPS.map((tip) => (
          <div
            key={tip.title}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5"
          >
            <h3 className="text-sm sm:text-base font-bold text-navy-900">
              {tip.title}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {tip.body}
            </p>
          </div>
        ))}
      </div>
    </motion.section>
  );
}
