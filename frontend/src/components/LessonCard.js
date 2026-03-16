"use client";
import Link from "next/link";
import { CheckCircleIcon, LockClosedIcon, ClockIcon, BoltIcon } from "@heroicons/react/24/solid";

const DOMAIN_CFG = {
  hardware:     { badge: "badge-hw",   dot: "bg-av-hw" },
  software:     { badge: "badge-sw",   dot: "bg-av-sw" },
  ethics:       { badge: "badge-eth",  dot: "bg-av-eth" },
  connectivity: { badge: "badge-conn", dot: "bg-av-conn" },
  hmi:          { badge: "badge-hmi",  dot: "bg-av-hmi" },
  operations:   { badge: "badge-ops",  dot: "bg-av-ops" },
};

const DIFF_COLOR = {
  beginner:     "diff-beginner",
  intermediate: "diff-intermediate",
  advanced:     "diff-advanced",
};

export default function LessonCard({ lesson }) {
  const {
    id, slug, title, description, domain, difficulty,
    xp_reward, token_reward, estimated_mins,
    completed, current_step, prerequisites = [],
  } = lesson;

  const completedSlugs = new Set(); // will be handled at tree level
  const isLocked   = prerequisites.length > 0 && !completed;
  const inProgress = !completed && (current_step ?? 0) > 0;
  const cfg        = DOMAIN_CFG[domain] ?? { badge: "bg-white/10 text-white/50", dot: "bg-white/30" };

  return (
    <Link
      href={isLocked ? "#" : `/lessons/${slug ?? id}`}
      onClick={(e) => isLocked && e.preventDefault()}
      className={`group relative flex flex-col gap-3.5 rounded-3xl border p-5 transition-all duration-200
        ${isLocked
          ? "border-white/[0.05] bg-white/[0.02] opacity-50 cursor-not-allowed"
          : completed
            ? "border-emerald-500/20 bg-emerald-500/[0.04] hover:border-emerald-500/30"
            : "border-white/[0.07] bg-av-surface hover:border-white/[0.15] hover:-translate-y-0.5"
        }`}
      style={!isLocked && !completed ? {
        boxShadow: "0 1px 3px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)"
      } : {}}
    >
      {/* Top row */}
      <div className="flex items-center justify-between">
        <span className={`domain-badge ${cfg.badge}`}>{domain}</span>
        <div className="flex items-center gap-1.5">
          {completed  && <CheckCircleIcon className="w-4.5 h-4.5 text-emerald-400" />}
          {isLocked   && <LockClosedIcon  className="w-4 h-4 text-white/20" />}
          {inProgress && !completed && (
            <span className="text-[10px] font-bold text-av-primary bg-av-primary/10 px-2 py-0.5 rounded-full">
              IN PROGRESS
            </span>
          )}
        </div>
      </div>

      {/* Title */}
      <div>
        <h3 className="font-semibold text-[15px] leading-snug text-white group-hover:text-white transition-colors">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-white/40 mt-1.5 line-clamp-2 leading-relaxed">{description}</p>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-3 text-[12px] text-white/35 mt-auto pt-3 border-t border-white/[0.06]">
        <span className="flex items-center gap-1">
          <ClockIcon className="w-3 h-3" /> {estimated_mins}m
        </span>
        <span className={`font-medium capitalize ${DIFF_COLOR[difficulty] ?? "text-white/40"}`}>
          {difficulty}
        </span>
        <span className="ml-auto flex items-center gap-1 text-av-accent font-semibold">
          <BoltIcon className="w-3 h-3" />+{xp_reward}
        </span>
      </div>
    </Link>
  );
}
