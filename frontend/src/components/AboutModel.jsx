import { motion } from "framer-motion";
import {
  SlidersHorizontal,
  GitBranch,
  Layers,
  ArrowRight,
  CheckCircle2,
  Database,
  AlertCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts";
import SegmentBadge from "./SegmentBadge";
import { formatPKR } from "../utils/formatters";

const SEGMENT_CHART_COLORS = {
  Affordable: "#10B981",
  "Mid-Range": "#F59E0B",
  Premium: "#8B5CF6",
};

export default function AboutModel({ stats }) {
  const s1 = stats?.stage1_metrics || null;
  const s2 = stats?.stage2_metrics || null;
  const segRanges = stats?.segment_ranges || null;
  const topFeatures = stats?.stage1_top_features || [];

  const pipelineSteps = [
    {
      step: "Step 1",
      title: "Property Features Input",
      icon: SlidersHorizontal,
      desc: "Location, House/Flat type, Area (Sq.Ft.), Bedrooms, Baths, and a missing-value flag (0 → NaN imputation).",
      tag: "Preprocessing Pipeline",
    },
    {
      step: "Step 2",
      title: "Stage 1: Decision Tree Price",
      icon: GitBranch,
      desc: "GridSearchCV-tuned DecisionTreeRegressor with log1p target transformation predicts listing price directly in PKR.",
      tag: s1 ? `Test R² = ${s1.r2}` : "Supervised Regression",
    },
    {
      step: "Step 3",
      title: "Stage 2: K-Means Segment (K=3)",
      icon: Layers,
      desc: "Trained on 5-fold out-of-fold Stage 1 predictions + area, beds & baths to classify Affordable, Mid-Range, or Premium.",
      tag: s2 ? `Silhouette = ${s2.selected_silhouette}` : "Unsupervised Clustering",
    },
  ];

  // Build Recharts data from real meta.json segment_ranges
  const segmentChartData = segRanges
    ? ["Affordable", "Mid-Range", "Premium"]
        .filter((k) => segRanges[k])
        .map((name) => ({
          segment: name,
          medianCrore: Number((segRanges[name].median / 1e7).toFixed(2)),
          centroidCrore: Number((segRanges[name].centroid_price / 1e7).toFixed(2)),
          share: segRanges[name].share_pct,
          count: segRanges[name].count,
        }))
    : [];

  const featureChartData = topFeatures.slice(0, 6).map((item) => ({
    feature: item.feature.replace("Location: ", ""),
    importancePct: Number((item.importance * 100).toFixed(1)),
  }));

  const metricCards = [
    {
      label: "Test R² Score",
      value: s1 ? `${(s1.r2 * 100).toFixed(1)}%` : "—",
      sub: s1 ? `Exact R² = ${s1.r2} (CV ${s1.cv_r2})` : "Loaded from meta.json",
    },
    {
      label: "Mean Absolute Error (MAE)",
      value: s1?.mae_formatted || "—",
      sub: s1 ? `Held-out test set (${s1.test_size?.toLocaleString()} rows)` : "PKR error",
    },
    {
      label: "Root Mean Squared Error (RMSE)",
      value: s1?.rmse_formatted || "—",
      sub: "Sensitive to luxury bungalow outliers",
    },
    {
      label: "K-Means Silhouette (K=3)",
      value: s2?.selected_silhouette ?? "—",
      sub: "Drops sharply at K=4, validating K=3",
    },
  ];

  return (
    <section
      id="about"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-16"
    >
      {/* Section Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <span className="w-1.5 h-8 rounded-full bg-navy-900" />
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              How the Two-Stage ML Model Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              End-to-end scikit-learn pipeline trained on cleaned Karachi Zameen.com listings
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-navy-900/5 border border-navy-900/10 text-xs font-semibold text-navy-900 self-start sm:self-auto">
          <Database className="w-3.5 h-3.5 text-gold-600" />
          Metrics loaded live from meta.json
        </span>
      </div>

      {/* 3-Step Architecture Flow */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
        {pipelineSteps.map(({ step, title, icon: Icon, desc, tag }, idx) => (
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: idx * 0.08 }}
            className="relative bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-navy-900 text-gold-400 shadow-sm">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-gold-500/15 text-navy-900">
                  {step}
                </span>
              </div>
              <h3 className="text-base font-bold text-navy-900">{title}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {desc}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-navy-800">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {tag}
              </span>
              {idx < 2 && (
                <ArrowRight className="w-4 h-4 text-gold-600 hidden md:block" />
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Real Model Evaluation Metrics Row */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((m) => (
          <div
            key={m.label}
            className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {m.label}
            </p>
            <p className="mt-1.5 text-2xl font-extrabold text-navy-900">
              {m.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* Interactive Charts (Real Data from meta.json) */}
      {(segmentChartData.length > 0 || featureChartData.length > 0) && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Chart 1: Market Segment Medians */}
          {segmentChartData.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-navy-900">
                    Stage 2 Segment Median Prices (PKR Crore)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Computed from out-of-fold training predictions (K=3)
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <SegmentBadge segment="Affordable" size="sm" showIcon={false} />
                  <SegmentBadge segment="Mid-Range" size="sm" showIcon={false} />
                  <SegmentBadge segment="Premium" size="sm" showIcon={false} />
                </div>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={segmentChartData}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <XAxis dataKey="segment" tick={{ fontSize: 12, fill: "#334155" }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      unit=" Cr"
                    />
                    <Tooltip
                      formatter={(val, _name, props) => [
                        `PKR ${val} Crore (${props.payload.share}% of market)`,
                        "Median Predicted Price",
                      ]}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="medianCrore" radius={[10, 10, 0, 0]} maxBarSize={64}>
                      {segmentChartData.map((entry) => (
                        <Cell
                          key={entry.segment}
                          fill={SEGMENT_CHART_COLORS[entry.segment] || "#0A1F4D"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
                {segmentChartData.map((d) => (
                  <div key={d.segment} className="bg-slate-50 rounded-xl py-2 px-1">
                    <span className="font-bold text-navy-900 block">{d.share}%</span>
                    <span className="text-[11px] text-slate-500">
                      {d.count.toLocaleString()} listings
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Chart 2: Top Stage 1 Feature Importances */}
          {featureChartData.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card flex flex-col justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-navy-900">
                  Stage 1 Top Feature Importances (%)
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Which property attributes most strongly drive Decision Tree splits
                </p>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={featureChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
                    >
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} unit="%" />
                      <YAxis
                        type="category"
                        dataKey="feature"
                        width={125}
                        tick={{ fontSize: 11, fill: "#1e293b" }}
                      />
                      <Tooltip
                        formatter={(val) => [`${val}%`, "Relative Importance"]}
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="importancePct" radius={[0, 8, 8, 0]} barSize={20}>
                        {featureChartData.map((entry, idx) => (
                          <Cell
                            key={entry.feature}
                            fill={idx === 0 ? "#F5B800" : "#0F2D6B"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
                <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>
                  Trained on <strong>Aug 2018 – Jul 2019</strong> Zameen.com asking
                  prices ({stats?.total_listings?.toLocaleString() || "34,228"} cleaned
                  listings, median{" "}
                  {stats?.median_price ? formatPKR(stats.median_price) : "PKR 1.30 Crore"}).
                  Property age, condition, and floor level are not present in the dataset.
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
