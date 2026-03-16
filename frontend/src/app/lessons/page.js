"use client";
/**
 * Lessons page — Domain picker → Learning Path
 * Physics: all animations use spring (stiffness/damping/mass), no linear easing.
 * UX:  skeleton loading, spring entrance, micro-interactions, sequential locking.
 */
import { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import CompletionCelebration from "@/components/CompletionCelebration";
import {
  CheckCircleIcon,
  LockClosedIcon,
  PlayIcon,
  ArrowLeftIcon,
  BoltIcon,
  ClockIcon,
  TrophyIcon,
} from "@heroicons/react/24/solid";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import useLessonStore from "@/store/lessonStore";
import useAuthStore   from "@/store/authStore";
import AuthGuard      from "@/components/AuthGuard";
import Navbar         from "@/components/Navbar";
import {
  DomainCardSkeleton,
  PathNodeSkeleton,
  SkeletonStyles,
} from "@/components/Skeleton";
import {
  responsive, gentle, bouncy, snappy,
  staggerContainer, staggerItem,
  cardGestures, btnGestures, nodeGestures,
  layoutTransition,
} from "@/lib/animations";

// ── Domain config ─────────────────────────────────────────────────────────────
const DOMAINS = {
  hardware: {
    label: "Hardware", emoji: "⚙️",
    tagline: "Sensors, compute & the physical AV stack",
    color: "text-av-hw", colorHex: "#f97316",
    bg: "bg-av-hw/10", border: "border-av-hw/25",
    bar: "bg-av-hw", glow: "rgba(249,115,22,0.18)",
    gradient: "from-orange-500/10 to-transparent",
  },
  software: {
    label: "Software", emoji: "💻",
    tagline: "Perception, planning & ML algorithms",
    color: "text-av-sw", colorHex: "#22d3ee",
    bg: "bg-av-sw/10", border: "border-av-sw/25",
    bar: "bg-av-sw", glow: "rgba(34,211,238,0.18)",
    gradient: "from-cyan-500/10 to-transparent",
  },
  ethics: {
    label: "Ethics", emoji: "⚖️",
    tagline: "Safety, bias, regulation & cybersecurity",
    color: "text-av-eth", colorHex: "#a855f7",
    bg: "bg-av-eth/10", border: "border-av-eth/25",
    bar: "bg-av-eth", glow: "rgba(168,85,247,0.18)",
    gradient: "from-purple-500/10 to-transparent",
  },
  connectivity: {
    label: "Connectivity", emoji: "📡",
    tagline: "V2X, edge computing & HD maps",
    color: "text-av-conn", colorHex: "#14b8a6",
    bg: "bg-av-conn/10", border: "border-av-conn/25",
    bar: "bg-av-conn", glow: "rgba(20,184,166,0.18)",
    gradient: "from-teal-500/10 to-transparent",
  },
  hmi: {
    label: "HMI", emoji: "🖥️",
    tagline: "Trust, interaction design & biometrics",
    color: "text-av-hmi", colorHex: "#f472b6",
    bg: "bg-av-hmi/10", border: "border-av-hmi/25",
    bar: "bg-av-hmi", glow: "rgba(244,114,182,0.18)",
    gradient: "from-pink-500/10 to-transparent",
  },
  operations: {
    label: "Operations", emoji: "🚦",
    tagline: "TaaS, fleet management & teleoperation",
    color: "text-av-ops", colorHex: "#60a5fa",
    bg: "bg-av-ops/10", border: "border-av-ops/25",
    bar: "bg-av-ops", glow: "rgba(96,165,250,0.18)",
    gradient: "from-blue-400/10 to-transparent",
  },
};

// ── Sequential + prerequisite locking ────────────────────────────────────────
function computeLockedState(lessons) {
  const completedSlugs = new Set(lessons.filter((l) => l.completed).map((l) => l.slug));
  const sorted = [...lessons].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  return sorted.map((l, idx) => {
    const explicitLocked =
      (l.prerequisites ?? []).length > 0 &&
      !(l.prerequisites ?? []).every((slug) => completedSlugs.has(slug));
    // Sequential: locked unless the previous lesson is completed
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const sequentialLocked = prev ? !prev.completed : false;
    return { ...l, isLocked: explicitLocked || sequentialLocked };
  });
}

// ── Domain picker ─────────────────────────────────────────────────────────────
function DomainPicker({ allLessons, onSelect, isLoading, onShowCertificate }) {
  const byDomain = useMemo(() => {
    const m = {};
    allLessons.forEach((l) => {
      if (!m[l.domain]) m[l.domain] = { total: 0, completed: 0 };
      m[l.domain].total++;
      if (l.completed) m[l.domain].completed++;
    });
    return m;
  }, [allLessons]);

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={gentle}
      >
        <h1 className="text-[length:var(--text-3xl)] font-bold text-white tracking-tight">
          Choose your track
        </h1>
        <p className="text-[length:var(--text-sm)] text-white/40 mt-2">
          Pick a learning path. Each lesson unlocks the next — complete them in order.
        </p>
      </motion.div>

      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        variants={staggerContainer(0.1, 0.1)}
        initial="hidden"
        animate="visible"
      >
        {isLoading
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <motion.div key={i} variants={staggerItem}>
                <DomainCardSkeleton />
              </motion.div>
            ))
          : Object.entries(DOMAINS).map(([domain, cfg]) => {
              const stats = byDomain[domain] ?? { total: 0, completed: 0 };
              const pct = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

              return (
                <motion.button
                  key={domain}
                  layoutId={`domain-card-${domain}`}
                  variants={staggerItem}
                  onClick={() => onSelect(domain)}
                  whileHover={{ y: -4, scale: 1.01, transition: snappy }}
                  whileTap={{ scale: 0.97, transition: snappy }}
                  className={`group relative overflow-hidden text-left rounded-4xl border p-7
                    bg-av-surface transition-colors duration-150 ${cfg.border}`}
                  style={{
                    boxShadow: `0 0 60px ${cfg.glow}, 0 2px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)`
                  }}
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${cfg.gradient}
                    opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

                  <div className="relative space-y-4">
                    <motion.span
                      className="text-5xl block"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ repeat: Infinity, duration: 3, delay: Object.keys(DOMAINS).indexOf(domain) * 0.7, ease: "easeInOut" }}
                    >
                      {cfg.emoji}
                    </motion.span>

                    <div>
                      <h2 className="text-[length:var(--text-xl)] font-bold text-white">{cfg.label}</h2>
                      <p className="text-[length:var(--text-xs)] text-white/45 mt-1 leading-relaxed">{cfg.tagline}</p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[length:var(--text-2xs)]">
                        <span className={`font-bold ${cfg.color}`}>{stats.completed}/{stats.total} lessons</span>
                        <span className="text-white/30">{pct}%</span>
                      </div>
                      <div className="progress-track">
                        <motion.div
                          className={`progress-fill ${cfg.bar}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ ...gentle, delay: 0.3 }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex items-center gap-1.5 text-[length:var(--text-xs)] font-semibold ${cfg.color}`}>
                        {pct === 100 ? "All done ✓" : pct > 0 ? "Continue" : "Start"}
                        {pct < 100 && (
                          <motion.span
                            animate={{ x: [0, 3, 0] }}
                            transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                          >
                            <ChevronRightIcon className="w-3.5 h-3.5" />
                          </motion.span>
                        )}
                      </div>
                      {pct === 100 && (
                        <motion.button
                          onClick={(e) => { e.stopPropagation(); onShowCertificate?.(domain); }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border"
                          style={{ borderColor: cfg.colorHex + "50", color: cfg.colorHex, background: cfg.colorHex + "12" }}
                          whileHover={{ scale: 1.06, background: cfg.colorHex + "25", transition: snappy }}
                          whileTap={{ scale: 0.94, transition: snappy }}
                        >
                          <TrophyIcon className="w-3 h-3" />
                          Certificate
                        </motion.button>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
      </motion.div>
    </div>
  );
}

// ── Learning path ─────────────────────────────────────────────────────────────
function LearningPath({ lessons: rawLessons, domain, onBack, isLoading, onDomainComplete }) {
  const cfg        = DOMAINS[domain];
  const lessons    = useMemo(() => computeLockedState(rawLessons), [rawLessons]);
  const firedRef   = useRef(false);

  // Fire completion callback exactly once when all domain lessons are done
  useEffect(() => {
    if (isLoading || !lessons.length || firedRef.current) return;
    const allDone = lessons.every((l) => l.completed);
    if (allDone) {
      firedRef.current = true;
      const key = `automind_celebrated_${domain}`;
      if (typeof window !== "undefined" && !localStorage.getItem(key)) {
        localStorage.setItem(key, "1");
        onDomainComplete?.(domain);
      }
    }
  }, [lessons, isLoading, domain, onDomainComplete]);

  return (
    <div className="space-y-8">
      {/* Header with shared layout */}
      <motion.div
        layoutId={`domain-card-${domain}`}
        layout
        transition={layoutTransition}
        className="flex items-start gap-4"
      >
        <motion.button
          onClick={onBack}
          whileHover={{ scale: 1.1, transition: snappy }}
          whileTap={{ scale: 0.9, transition: snappy }}
          className="mt-1 p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] transition-colors shrink-0"
        >
          <ArrowLeftIcon className="w-4 h-4 text-white/60" />
        </motion.button>
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="text-[length:var(--text-3xl)]">{cfg.emoji}</span>
            <h1 className="text-[length:var(--text-2xl)] font-bold text-white">{cfg.label}</h1>
          </div>
          <p className="text-[length:var(--text-xs)] text-white/40">{cfg.tagline}</p>
        </div>
      </motion.div>

      {/* Path */}
      <div className="relative max-w-xl mx-auto">
        {/* Spine */}
        <div className="absolute left-[27px] top-8 bottom-8 w-px bg-white/[0.06]" />

        {isLoading
          ? [0, 1, 2, 3].map((i) => (
              <div key={i} className="mb-8">
                <PathNodeSkeleton />
              </div>
            ))
          : (
            <motion.div
              variants={staggerContainer(0.05, 0.09)}
              initial="hidden"
              animate="visible"
            >
              {lessons.map((lesson, idx) => {
                const isActive   = !lesson.completed && !lesson.isLocked;
                const inProgress = isActive && (lesson.current_step ?? 0) > 0;

                return (
                  <motion.div
                    key={lesson.id}
                    variants={staggerItem}
                    className="relative flex items-start gap-5 mb-8 last:mb-0"
                  >
                    {/* Node */}
                    <div className="relative z-10 shrink-0 mt-1">
                      {lesson.isLocked ? (
                        <div className="w-[54px] h-[54px] rounded-full bg-white/[0.04] border border-white/[0.07] flex items-center justify-center">
                          <LockClosedIcon className="w-5 h-5 text-white/12" />
                        </div>
                      ) : lesson.completed ? (
                        <motion.div
                          className="w-[54px] h-[54px] rounded-full flex items-center justify-center"
                          initial={{ scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ ...bouncy, delay: idx * 0.04 }}
                          style={{
                            background: `linear-gradient(135deg, ${cfg.colorHex}cc, ${cfg.colorHex}55)`,
                            boxShadow: `0 0 20px ${cfg.colorHex}40`,
                          }}
                        >
                          <CheckCircleIcon className="w-7 h-7 text-white" />
                        </motion.div>
                      ) : (
                        <motion.a
                          href={`/lessons/${lesson.slug ?? lesson.id}`}
                          {...nodeGestures}
                          className="block"
                        >
                          <div
                            className={`w-[54px] h-[54px] rounded-full border-2 flex items-center justify-center
                              cursor-pointer bg-av-surface ${inProgress ? "animate-node-pulse" : ""}`}
                            style={{
                              borderColor: cfg.colorHex,
                              boxShadow: `0 0 24px ${cfg.colorHex}35`,
                            }}
                          >
                            <PlayIcon className="w-5 h-5 ml-0.5" style={{ color: cfg.colorHex }} />
                          </div>
                        </motion.a>
                      )}
                      {/* Step number bubble */}
                      <div className="absolute -bottom-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-av-bg border border-white/[0.1] flex items-center justify-center px-1">
                        <span className="text-[9px] font-bold text-white/30">{idx + 1}</span>
                      </div>
                    </div>

                    {/* Info card */}
                    {lesson.isLocked ? (
                      <div className="flex-1 rounded-2xl border border-white/[0.04] bg-white/[0.015] p-4">
                        <div className="flex items-center gap-2">
                          <LockClosedIcon className="w-3 h-3 text-white/15 shrink-0" />
                          <h3 className="font-semibold text-[length:var(--text-sm)] text-white/25 line-through decoration-white/10">
                            {lesson.title}
                          </h3>
                        </div>
                        <p className="text-[length:var(--text-2xs)] text-white/15 mt-1">
                          Complete lesson {idx} to unlock
                        </p>
                      </div>
                    ) : (
                      <motion.a
                        href={`/lessons/${lesson.slug ?? lesson.id}`}
                        className="flex-1"
                        whileHover={{ x: 2, transition: snappy }}
                        whileTap={{ scale: 0.98, transition: snappy }}
                      >
                        <div
                          className={`rounded-2xl border p-4 transition-colors duration-150 cursor-pointer
                            ${lesson.completed
                              ? "border-white/[0.07] bg-white/[0.025]"
                              : "border-white/[0.09] bg-av-surface hover:border-white/[0.18] hover:bg-av-surfaceHi"
                            }`}
                          style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.03)" }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className={`font-semibold text-[length:var(--text-sm)] leading-snug
                              ${lesson.completed ? "text-white/50" : "text-white"}`}>
                              {lesson.title}
                            </h3>
                            {inProgress && (
                              <motion.span
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={bouncy}
                                className="shrink-0 text-[10px] font-bold text-av-primary bg-av-primary/10 px-2 py-0.5 rounded-full"
                              >
                                RESUME
                              </motion.span>
                            )}
                            {lesson.completed && (
                              <CheckCircleIcon className="w-4 h-4 text-emerald-400/60 shrink-0 mt-0.5" />
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-2 text-[length:var(--text-2xs)] text-white/30">
                            <span className={`font-medium capitalize ${
                              lesson.difficulty === "beginner"     ? "text-emerald-400/60" :
                              lesson.difficulty === "intermediate" ? "text-amber-400/60"   :
                              "text-red-400/60"
                            }`}>{lesson.difficulty}</span>
                            <span className="flex items-center gap-1">
                              <ClockIcon className="w-2.5 h-2.5" />{lesson.estimated_mins}m
                            </span>
                            <span className="flex items-center gap-1 text-av-accent/60">
                              <BoltIcon className="w-2.5 h-2.5" />+{lesson.xp_reward}
                            </span>
                          </div>
                        </div>
                      </motion.a>
                    )}
                  </motion.div>
                );
              })}
            </motion.div>
          )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
function LessonsPageInner() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const { user }     = useAuthStore();
  const { lessons, fetchLessons, isLoading } = useLessonStore();

  const [activeDomain,    setActiveDomain]    = useState(searchParams.get("domain") || null);
  const [celebration,     setCelebration]     = useState(null); // { domain, isMaster }
  const masterFiredRef = useRef(false);

  useEffect(() => { fetchLessons(); }, [user]);

  // Check for full-curriculum mastery once all lessons load
  useEffect(() => {
    if (isLoading || !lessons.length || masterFiredRef.current) return;
    const allDone = lessons.every((l) => l.completed);
    if (allDone) {
      masterFiredRef.current = true;
      const key = "automind_celebrated_master";
      if (typeof window !== "undefined" && !localStorage.getItem(key)) {
        localStorage.setItem(key, "1");
        setCelebration({ domain: null, isMaster: true });
      }
    }
  }, [lessons, isLoading]);

  function handleSelect(domain) {
    setActiveDomain(domain);
    router.replace(`/lessons?domain=${domain}`, { scroll: false });
  }
  function handleBack() {
    setActiveDomain(null);
    router.replace("/lessons", { scroll: false });
  }
  function handleDomainComplete(domain) {
    setCelebration({ domain, isMaster: false });
  }
  function handleShowCertificate(domain) {
    setCelebration({ domain, isMaster: false });
  }

  const domainLessons = useMemo(
    () => lessons.filter((l) => l.domain === activeDomain),
    [lessons, activeDomain]
  );

  return (
    <div className="min-h-screen">
      <SkeletonStyles />
      <Navbar />
      <main className="max-w-5xl mx-auto px-5 py-10">
        <AnimatePresence mode="wait">
          {activeDomain ? (
            <motion.div key={`path-${activeDomain}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={responsive}
            >
              <LearningPath
                lessons={domainLessons}
                domain={activeDomain}
                onBack={handleBack}
                onDomainComplete={handleDomainComplete}
                isLoading={isLoading && !domainLessons.length}
              />
            </motion.div>
          ) : (
            <motion.div key="picker"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={responsive}
            >
              <DomainPicker
                allLessons={lessons}
                onSelect={handleSelect}
                onShowCertificate={handleShowCertificate}
                isLoading={isLoading && !lessons.length}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ── Completion celebration overlay ── */}
      <AnimatePresence>
        {celebration && (
          <CompletionCelebration
            key="celebration"
            domain={celebration.domain}
            isMaster={celebration.isMaster}
            username={user?.username ?? user?.email ?? "Champion"}
            onClose={() => setCelebration(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LessonsPage() {
  return <AuthGuard><LessonsPageInner /></AuthGuard>;
}
