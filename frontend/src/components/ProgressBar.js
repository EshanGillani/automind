"use client";
/**
 * ProgressBar — thin horizontal bar showing value/max progress.
 * Supports an optional animated fill via framer-motion.
 */
import { motion } from "framer-motion";

export default function ProgressBar({
  value = 0,
  max   = 100,
  label,
  showPercent = false,
  color = "bg-av-primary",
  height = "h-2.5",
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex justify-between text-xs text-white/50 mb-1">
          {label && <span>{label}</span>}
          {showPercent && <span>{pct}%</span>}
        </div>
      )}
      <div className={`w-full ${height} bg-white/10 rounded-full overflow-hidden`}>
        <motion.div
          className={`${height} ${color} rounded-full`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
