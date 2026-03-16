"use client";
/**
 * StreakCounter — displays the user's current daily learning streak.
 * compact mode → small pill for the dashboard stat row.
 */
import { FireIcon } from "@heroicons/react/24/solid";

export default function StreakCounter({ streak = 0, compact = false }) {
  const color = streak >= 7 ? "text-orange-400" : streak >= 3 ? "text-amber-400" : "text-white/60";

  if (compact) {
    return (
      <div className="card flex flex-col items-center text-center gap-1">
        <span className={`text-3xl font-bold flex items-center gap-1 ${color}`}>
          <FireIcon className="w-7 h-7" />
          {streak}
        </span>
        <span className="text-sm text-white/50">Day Streak</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <FireIcon className={`w-5 h-5 ${color}`} />
      <span className={`font-semibold ${color}`}>{streak} day streak</span>
    </div>
  );
}
