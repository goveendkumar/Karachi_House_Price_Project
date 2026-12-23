/**
 * Formatting & unit conversion utilities for Karachi real estate values.
 */

export const SQFT_PER_MARLA = 272.25;

/**
 * Format PKR into Pakistani Lakh / Crore notation.
 * Examples:
 *   18500000 -> "PKR 1.85 Crore"
 *   8500000  -> "PKR 85.00 Lakh" (or compact "PKR 85 Lakh" when whole)
 */
export function formatPKR(amount, { compact = false } = {}) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "—";
  }
  const num = Number(amount);
  if (num >= 1e7) {
    const crore = num / 1e7;
    const formatted = compact ? crore.toFixed(2).replace(/\.00$/, "") : crore.toFixed(2);
    return `PKR ${formatted} ${compact ? "Cr" : "Crore"}`;
  }
  if (num >= 1e5) {
    const lakh = num / 1e5;
    const formatted =
      Math.abs(lakh - Math.round(lakh)) < 0.005
        ? Math.round(lakh).toString()
        : lakh.toFixed(2);
    return `PKR ${formatted} Lakh`;
  }
  return `PKR ${Math.round(num).toLocaleString("en-PK")}`;
}

/** Format raw PKR with commas (e.g. "PKR 18,500,000"). */
export function formatExactPKR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "—";
  }
  return `PKR ${Math.round(Number(amount)).toLocaleString("en-US")}`;
}

/** Convert marla to square feet (1 marla = 272.25 sq.ft.). */
export function marlaToSqft(marla) {
  return Number(marla) * SQFT_PER_MARLA;
}

/** Convert square feet to marla. */
export function sqftToMarla(sqft) {
  return Number(sqft) / SQFT_PER_MARLA;
}

/** Format area cleanly in Sq.Ft. */
export function formatSqft(sqft) {
  if (!sqft && sqft !== 0) return "—";
  return `${Math.round(Number(sqft)).toLocaleString("en-US")} Sq.Ft.`;
}

/** Build a natural Zameen-style listing title from property attributes. */
export function buildListingTitle(listing) {
  const marla = sqftToMarla(listing.area_sqft);
  const marlaRounded = marla >= 1 ? Number(marla.toFixed(1)) : null;
  if (listing.type === "House" && marlaRounded) {
    if (marlaRounded >= 20 && Math.abs(marlaRounded % 20) < 0.5) {
      const kanal = Math.round(marlaRounded / 20);
      return `${kanal} Kanal House for Sale`;
    }
    return `${marlaRounded} Marla House for Sale`;
  }
  if (listing.type === "Flat" && listing.bedrooms) {
    return `${listing.bedrooms} Bed Flat for Sale`;
  }
  return `${listing.type} for Sale`;
}
