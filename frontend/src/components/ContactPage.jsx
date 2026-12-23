import { motion } from "framer-motion";

export default function ContactPage() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
    >
      <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
        Contact an agent
      </h1>

      <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
        Ready to buy or sell? Find current listings and property agents in
        Karachi on Zameen.com.
      </p>

      <div className="mt-6">
        <a
          href="https://www.zameen.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gold-500 hover:bg-gold-600 text-navy-950 font-bold text-sm shadow-md shadow-gold-500/25 transition-colors"
        >
          Visit Zameen.com
        </a>
      </div>

      <p className="mt-6 text-xs sm:text-sm text-slate-500 leading-relaxed">
        This website is not connected with Zameen.com. Check an agent&apos;s
        details before making any payment.
      </p>
    </motion.section>
  );
}
