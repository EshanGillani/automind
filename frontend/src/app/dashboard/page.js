"use client";
/**
 * Dashboard — overhauled with spring physics, skeletons, micro-interactions.
 */
import { useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import AuthGuard from "@/components/AuthGuard";
import Navbar from "@/components/Navbar";
import useAuthStore from "@/store/authStore";
import useLessonStore from "@/store/lessonStore";
import useGamificationStore from "@/store/gamificationStore";
import { BoltIcon, FireIcon, TrophyIcon } from "@heroicons/react/24/solid";
import { AcademicCapIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import {
  DashboardHeroSkeleton,
  DomainCardSkeleton,
  SkeletonStyles,
  Bone,
} from "@/components/Skeleton";
import {
  gentle, responsive, bouncy, snappy,
  staggerContainer, staggerItem,
  cardGestures,
  fadeUp,
} from "@/lib/animations";

const DOMAIN_CFG = {
  hardware: {
    label: "Hardware", icon: "⚙️",
    color: "text-av-hw", colorHex: "#f97316",
    bg: "bg-av-hw/10", border: "border-av-hw/20",
    bar: "bg-av-hw", glow: "rgba(249,115,22,0.12)",
    gradient: "from-orange-500/10 to-transparent",
    href: "/lessons?domain=hardware",
  },
  software: {
    label: "Software", icon: "💻",
    color: "text-av-sw", colorHex: "#22d3ee",
    bg: "bg-av-sw/10", border: "border-av-sw/20",
    bar: "bg-av-sw", glow: "rgba(34,211,238,0.12)",
    gradient: "from-cyan-500/10 to-transparent",
    href: "/lessons?domain=software",
  },
  ethics: {
    label: "Ethics", icon: "⚖️",
    color: "text-av-eth", colorHex: "#a855f7",
    bg: "bg-av-eth/10", border: "border-av-eth/20",
    bar: "bg-av-eth", glow: "rgba(168,85,247,0.12)",
    gradient: "from-purple-500/10 to-transparent",
    href: "/lessons?domain=ethics",
  },
  connectivity: {
    label: "Connectivity", icon: "📡",
    color: "text-av-conn", colorHex: "#14b8a6",
    bg: "bg-av-conn/10", border: "border-av-conn/20",
    bar: "bg-av-conn", glow: "rgba(20,184,166,0.12)",
    gradient: "from-teal-500/10 to-transparent",
    href: "/lessons?domain=connectivity",
  },
  hmi: {
    label: "HMI", icon: "🖥️",
    color: "text-av-hmi", colorHex: "#f472b6",
    bg: "bg-av-hmi/10", border: "border-av-hmi/20",
    bar: "bg-av-hmi", glow: "rgba(244,114,182,0.12)",
    gradient: "from-pink-500/10 to-transparent",
    href: "/lessons?domain=hmi",
  },
  operations: {
    label: "Operations", icon: "🚦",
    color: "text-av-ops", colorHex: "#60a5fa",
    bg: "bg-av-ops/10", border: "border-av-ops/20",
    bar: "bg-av-ops", glow: "rgba(96,165,250,0.12)",
    gradient: "from-blue-400/10 to-transparent",
    href: "/lessons?domain=operations",
  },
};

function DashboardInner() {
  const { user }                              = useAuthStore();
  const { lessons, fetchLessons, isLoading } = useLessonStore();
  const { fetchBadges, badges }              = useGamificationStore();

  useEffect(() => {
    fetchLessons();
    fetchBadges();
  }, [user]);

  const completedCount = lessons.filter((l) => l.completed).length;
  const totalCount     = lessons.length;

  const byDomain = lessons.reduce((acc, l) => {
    if (!acc[l.domain]) acc[l.domain] = { total: 0, completed: 0 };
    acc[l.domain].total++;
    if (l.completed) acc[l.domain].completed++;
    return acc;
  }, {});

  const inProgressLesson = lessons.find((l) => !l.completed && (l.current_step ?? 0) > 0);

  const xp           = user?.xp ?? 0;
  const level        = Math.floor(xp / 200) + 1;
  const xpIntoLevel  = xp % 200;
  const xpProgress   = (xpIntoLevel / 200) * 100;

  const isContentLoading = isLoading && !lessons.length;

  return (
    <div className="min-h-screen">
      <SkeletonStyles />
      <Navbar />
      <main className="max-w-5xl mx-auto px-5 py-10 space-y-10">

        {/* ── Hero ── */}
        {isContentLoading ? (
          <DashboardHeroSkeleton />
        ) : (
          <motion.section
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-6"
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            <div>
              <p className="section-label mb-2">Welcome back</p>
              <h1 className="text-[length:var(--text-3xl)] font-bold text-white tracking-tight">
                {user?.username ?? "Learner"} 👋
              </h1>
              <p className="text-[length:var(--text-sm)] text-white/40 mt-1.5">
                {completedCount === 0
                  ? "Start your first lesson to earn XP!"
                  : `${completedCount} lesson${completedCount !== 1 ? "s" : ""} completed · Keep it up!`}
              </p>
            </div>

            {/* XP level card */}
            <motion.div
              className="flex items-center gap-5 bg-av-surface border border-white/[0.07] rounded-3xl px-6 py-4 shrink-0"
              style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)" }}
              whileHover={{ y: -2, transition: snappy }}
            >
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] text-white/25 uppercase tracking-widest font-bold">Lvl</span>
                <motion.span
                  key={level}
                  className="text-[length:var(--text-4xl)] font-bold text-white leading-none"
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={bouncy}
                >
                  {level}
                </motion.span>
              </div>
              <div className="flex flex-col gap-1.5 min-w-[130px]">
                <div className="flex justify-between text-[length:var(--text-2xs)]">
                  <span className="font-semibold text-av-accent">{xp.toLocaleString()} XP</span>
                  <span className="text-white/30">{200 - xpIntoLevel} to next</span>
                </div>
                <div className="progress-track">
                  <motion.div
                    className="progress-fill bg-gradient-to-r from-av-accent to-amber-400"
                    initial={{ width: 0 }}
                    animate={{ width: `${xpProgress}%` }}
                    transition={{ ...gentle, delay: 0.5 }}
                  />
                </div>
                <div className="flex items-center gap-3 text-[length:var(--text-2xs)] text-white/25 mt-0.5">
                  {(user?.streak_count ?? 0) > 0 && (
                    <span className="flex items-center gap-1 text-orange-400/80">
                      <FireIcon className="w-2.5 h-2.5" />
                      {user.streak_count}d
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <TrophyIcon className="w-2.5 h-2.5 text-amber-400/70" />
                    {badges?.length ?? 0} badges
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.section>
        )}

        {/* ── Continue learning ── */}
        {inProgressLesson && (
          <motion.section
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.15 }}
          >
            <p className="section-label mb-3">Continue where you left off</p>
            <motion.div whileHover={{ y: -3, transition: snappy }} whileTap={{ scale: 0.99, transition: snappy }}>
              <Link
                href={`/lessons/${inProgressLesson.slug ?? inProgressLesson.id}`}
                className="group flex items-center justify-between gap-4 bg-av-surface border border-av-primary/20
                  rounded-3xl p-5 hover:border-av-primary/40 transition-colors duration-150"
                style={{ boxShadow: "0 0 30px rgba(99,102,241,0.07), inset 0 1px 0 rgba(255,255,255,0.04)" }}
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-av-primary/12 border border-av-primary/15 flex items-center justify-center shrink-0">
                    <AcademicCapIcon className="w-5 h-5 text-av-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-[length:var(--text-base)] text-white">{inProgressLesson.title}</p>
                    <p className="text-[length:var(--text-xs)] text-white/35 mt-0.5 capitalize">
                      {inProgressLesson.domain} · {inProgressLesson.difficulty}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold text-av-primary bg-av-primary/10 px-3 py-1 rounded-full">
                    Resume
                  </span>
                  <ChevronRightIcon className="w-4 h-4 text-white/25 group-hover:text-white/60 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            </motion.div>
          </motion.section>
        )}

        {/* ── Domain tracks ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <p className="section-label">Learning tracks</p>
            <Link href="/lessons" className="text-[length:var(--text-xs)] text-white/35 hover:text-white/70 transition-colors">
              View all →
            </Link>
          </div>

          {isContentLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[0,1,2,3,4,5].map((i) => <DomainCardSkeleton key={i} />)}
            </div>
          ) : (
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              variants={staggerContainer(0.1, 0.1)}
              initial="hidden"
              animate="visible"
            >
              {Object.entries(DOMAIN_CFG).map(([domain, cfg], i) => {
                const stats = byDomain[domain] ?? { total: 0, completed: 0 };
                const pct   = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

                return (
                  <motion.div key={domain} variants={staggerItem}>
                    <motion.div
                      whileHover={{ y: -4, scale: 1.01, transition: snappy }}
                      whileTap={{ scale: 0.97, transition: snappy }}
                    >
                      <Link
                        href={cfg.href}
                        className={`relative overflow-hidden flex flex-col gap-4 rounded-3xl border p-6
                          bg-av-surface transition-colors duration-150 ${cfg.border} hover:${cfg.border.replace('/20','/40')}`}
                        style={{
                          boxShadow: `0 0 40px ${cfg.glow}, 0 1px 4px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)`
                        }}
                      >
                        <div className={`absolute -top-6 -right-6 w-24 h-24 rounded-full ${cfg.bg} blur-2xl pointer-events-none`} />

                        <div className="relative">
                          <motion.span
                            className="text-4xl block mb-3"
                            animate={{ y: [0, -4, 0] }}
                            transition={{ repeat: Infinity, duration: 3, delay: i * 0.6, ease: "easeInOut" }}
                          >
                            {cfg.icon}
                          </motion.span>
                          <h3 className="font-bold text-[length:var(--text-lg)] text-white">{cfg.label}</h3>
                          <p className={`text-[length:var(--text-2xs)] font-semibold ${cfg.color} mt-0.5`}>
                            {stats.completed}/{stats.total} complete
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <div className="progress-track">
                            <motion.div
                              className={`progress-fill ${cfg.bar}`}
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ ...gentle, delay: 0.4 + i * 0.1 }}
                              style={{ opacity: 0.85 }}
                            />
                          </div>
                          <div className="flex justify-between text-[length:var(--text-2xs)] text-white/25">
                            <span>{pct}% complete</span>
                            <span className={`font-semibold ${cfg.color}`}>
                              {pct === 100 ? "Done ✓" : "Continue →"}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </section>

        {/* ── Badges ── */}
        {(badges?.length ?? 0) > 0 && (
          <motion.section
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.3 }}
          >
            <p className="section-label mb-3">Badges earned</p>
            <motion.div
              className="flex flex-wrap gap-3"
              variants={staggerContainer(0.2, 0.06)}
              initial="hidden"
              animate="visible"
            >
              {badges.map((b) => (
                <motion.div
                  key={b.id}
                  variants={staggerItem}
                  whileHover={{ y: -2, scale: 1.04, transition: bouncy }}
                  className="flex items-center gap-2.5 bg-av-surface border border-white/[0.07] rounded-2xl px-4 py-2.5"
                  style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)" }}
                >
                  <span className="text-xl">{b.icon ?? "🏅"}</span>
                  <div>
                    <p className="text-[length:var(--text-sm)] font-semibold text-white">{b.name}</p>
                    {b.description && (
                      <p className="text-[length:var(--text-2xs)] text-white/30">{b.description}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </motion.section>
        )}

      </main>
    </div>
  );
}

export default function DashboardPage() {
  return <AuthGuard><DashboardInner /></AuthGuard>;
}
