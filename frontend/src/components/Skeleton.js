"use client";
/**
 * Skeleton loading system
 * Shimmer-animated placeholders for loading states.
 * Sizes/shapes match the real content so layout doesn't shift on hydration.
 */

// ── Primitive ─────────────────────────────────────────────────────────────────

export function Bone({ className = "" }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-white/[0.05] ${className}`}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 -translate-x-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%)",
          animation: "sk-shimmer 1.8s ease-in-out infinite",
        }}
      />
    </div>
  );
}

// ── Composed skeletons ────────────────────────────────────────────────────────

/** Lesson card placeholder */
export function LessonCardSkeleton() {
  return (
    <div className="rounded-3xl border border-white/[0.05] bg-av-surface p-5 space-y-4">
      <div className="flex justify-between">
        <Bone className="h-5 w-20 rounded-full" />
        <Bone className="h-5 w-5 rounded-full" />
      </div>
      <div className="space-y-2">
        <Bone className="h-5 w-3/4" />
        <Bone className="h-3.5 w-full" />
        <Bone className="h-3.5 w-2/3" />
      </div>
      <div className="flex gap-3 pt-2 border-t border-white/[0.05]">
        <Bone className="h-3.5 w-10" />
        <Bone className="h-3.5 w-16" />
        <Bone className="h-3.5 w-12 ml-auto" />
      </div>
    </div>
  );
}

/** Domain picker card placeholder */
export function DomainCardSkeleton() {
  return (
    <div className="rounded-4xl border border-white/[0.06] bg-av-surface p-7 space-y-5">
      <Bone className="h-12 w-12 rounded-2xl" />
      <div className="space-y-2">
        <Bone className="h-6 w-32" />
        <Bone className="h-4 w-full" />
        <Bone className="h-4 w-2/3" />
      </div>
      <div className="space-y-2 pt-2">
        <div className="flex justify-between">
          <Bone className="h-3 w-20" />
          <Bone className="h-3 w-8" />
        </div>
        <Bone className="h-2 w-full rounded-full" />
      </div>
      <Bone className="h-4 w-24" />
    </div>
  );
}

/** Dashboard stat block */
export function DashboardHeroSkeleton() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
      <div className="space-y-3">
        <Bone className="h-3.5 w-28" />
        <Bone className="h-9 w-48" />
        <Bone className="h-4 w-64" />
      </div>
      <div className="rounded-3xl border border-white/[0.06] bg-av-surface px-6 py-4 flex items-center gap-5">
        <div className="space-y-1.5 items-center flex flex-col">
          <Bone className="h-3 w-10" />
          <Bone className="h-10 w-10 rounded-xl" />
        </div>
        <div className="space-y-2 min-w-[120px]">
          <div className="flex justify-between gap-2">
            <Bone className="h-3 w-16" />
            <Bone className="h-3 w-12" />
          </div>
          <Bone className="h-2 w-full rounded-full" />
          <Bone className="h-3 w-24" />
        </div>
      </div>
    </div>
  );
}

/** Learning path node + card row */
export function PathNodeSkeleton({ side = 0 }) {
  return (
    <div className="flex items-start gap-5">
      <Bone className="w-[54px] h-[54px] rounded-full shrink-0 mt-1" />
      <div className="flex-1 rounded-2xl border border-white/[0.05] p-4 space-y-2.5">
        <Bone className="h-4 w-3/5" />
        <div className="flex gap-3">
          <Bone className="h-3 w-16" />
          <Bone className="h-3 w-12" />
          <Bone className="h-3 w-14" />
        </div>
      </div>
    </div>
  );
}

/** Inline shimmer keyframe — injected once as a style tag */
export function SkeletonStyles() {
  return (
    <style>{`
      @keyframes sk-shimmer {
        0%   { transform: translateX(-100%); }
        100% { transform: translateX(200%); }
      }
    `}</style>
  );
}
