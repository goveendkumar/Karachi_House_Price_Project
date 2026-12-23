import { Sparkles, TrendingUp, Tag } from "lucide-react";

const SEGMENT_STYLES = {
  Affordable: {
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    solid: "bg-emerald-600 text-white border-emerald-700",
    dot: "bg-emerald-500",
    icon: Tag,
  },
  "Mid-Range": {
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    solid: "bg-amber-500 text-navy-950 border-amber-600",
    dot: "bg-amber-500",
    icon: TrendingUp,
  },
  Premium: {
    badge: "bg-purple-100 text-purple-800 border-purple-200",
    solid: "bg-purple-600 text-white border-purple-700",
    dot: "bg-purple-500",
    icon: Sparkles,
  },
};

export default function SegmentBadge({
  segment,
  size = "md",
  variant = "soft",
  showIcon = true,
}) {
  const style = SEGMENT_STYLES[segment] || {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    solid: "bg-slate-700 text-white border-slate-800",
    dot: "bg-slate-500",
    icon: Tag,
  };
  const Icon = style.icon;

  const sizeClasses = {
    sm: "text-[11px] px-2.5 py-0.5 gap-1",
    md: "text-xs px-3 py-1 gap-1.5",
    lg: "text-sm px-4 py-1.5 gap-2",
  }[size];

  const colorClasses = variant === "solid" ? style.solid : style.badge;

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border whitespace-nowrap ${sizeClasses} ${colorClasses}`}
    >
      {showIcon ? (
        <Icon className={size === "lg" ? "w-4 h-4" : "w-3 h-3"} />
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      )}
      <span>{segment}</span>
    </span>
  );
}
