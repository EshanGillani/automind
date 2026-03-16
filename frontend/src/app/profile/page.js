"use client";
/**
 * Profile page — /profile
 * Shows user stats, badge collection, XP history, and token wallet.
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AuthGuard      from "@/components/AuthGuard";
import { motion } from "framer-motion";
import { BoltIcon, FireIcon, TrophyIcon, CurrencyDollarIcon } from "@heroicons/react/24/solid";

import useAuthStore         from "@/store/authStore";
import useGamificationStore from "@/store/gamificationStore";
import Navbar               from "@/components/Navbar";
import ProgressBar          from "@/components/ProgressBar";
import TokenWallet          from "@/components/TokenWallet";

export default function ProfilePage() {
  const { user }                               = useAuthStore();
  const { badges, xpHistory, fetchBadges,
          fetchXPHistory, isLoading }           = useGamificationStore();
  const router                                 = useRouter();

  useEffect(() => {
    fetchBadges();
    fetchXPHistory();
  }, [user]);

  // XP to next "level" milestone (every 500 XP)
  const xpLevel      = Math.floor((user?.xp ?? 0) / 500) + 1;
  const xpInLevel    = (user?.xp ?? 0) % 500;
  const xpToNext     = 500;

  const earnedBadges  = badges.filter((b) => b.earned_at);
  const lockedBadges  = badges.filter((b) => !b.earned_at);

  return (
    <AuthGuard>
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">

        {/* ── Profile header ──────────────────────────────────────────────── */}
        <section className="card flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-av-primary to-av-secondary flex items-center justify-center text-3xl font-bold text-white shrink-0">
            {user?.username?.[0]?.toUpperCase()}
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h1 className="text-2xl font-bold">{user?.username}</h1>
            <p className="text-white/50 text-sm">{user?.email}</p>

            <div className="flex flex-wrap justify-center sm:justify-start gap-4 mt-4 text-sm">
              <Stat icon={<BoltIcon className="w-4 h-4 text-av-accent" />}
                    label="XP" value={user?.xp?.toLocaleString()} />
              <Stat icon={<FireIcon className="w-4 h-4 text-orange-400" />}
                    label="Streak" value={`${user?.streak_count} days`} />
              <Stat icon={<CurrencyDollarIcon className="w-4 h-4 text-av-token" />}
                    label="Tokens" value={user?.av_tokens} />
              <Stat icon={<TrophyIcon className="w-4 h-4 text-av-primary" />}
                    label="Rank" value={user?.leaderboard_rank ? `#${user?.leaderboard_rank}` : "—"} />
            </div>
          </div>
        </section>

        {/* ── XP Level progress ───────────────────────────────────────────── */}
        <section className="card space-y-3">
          <div className="flex justify-between items-baseline">
            <h2 className="font-semibold">Level {xpLevel}</h2>
            <span className="text-sm text-white/50">{xpInLevel} / {xpToNext} XP to Level {xpLevel + 1}</span>
          </div>
          <ProgressBar value={xpInLevel} max={xpToNext} color="bg-av-accent" />
          <p className="text-xs text-white/30">Lessons completed: {user?.lessons_completed ?? "—"}</p>
        </section>

        {/* ── Badges ──────────────────────────────────────────────────────── */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Badges</h2>

          {earnedBadges.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {earnedBadges.map((badge) => (
                <BadgeCard key={badge.id} badge={badge} earned />
              ))}
            </div>
          )}

          {lockedBadges.length > 0 && (
            <>
              <h3 className="text-sm font-semibold text-white/40 uppercase tracking-wide mt-4">Locked</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {lockedBadges.map((badge) => (
                  <BadgeCard key={badge.id} badge={badge} earned={false} />
                ))}
              </div>
            </>
          )}

          {!badges.length && !isLoading && (
            <p className="text-white/40 text-sm">Complete lessons to unlock badges.</p>
          )}
        </section>

        {/* ── Token wallet ────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-xl font-bold mb-4">Token Wallet</h2>
          <TokenWallet balance={user?.av_tokens} />
        </section>

        {/* ── XP history ──────────────────────────────────────────────────── */}
        <section className="card space-y-3">
          <h2 className="font-semibold">Recent XP Events</h2>
          {xpHistory.length > 0 ? (
            <ul className="divide-y divide-white/5 text-sm">
              {xpHistory.map((evt, i) => (
                <li key={i} className="py-2.5 flex justify-between gap-4">
                  <div>
                    <span className="capitalize text-white/80">{evt.reason.replace(/_/g, " ")}</span>
                    {evt.metadata?.lessonId && (
                      <span className="text-white/40 text-xs ml-2">lesson</span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-semibold ${evt.amount >= 0 ? "text-av-accent" : "text-red-400"}`}>
                      {evt.amount >= 0 ? "+" : ""}{evt.amount} XP
                    </span>
                    <div className="text-white/30 text-xs">
                      {new Date(evt.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-white/40 text-sm">No XP events yet — complete your first lesson!</p>
          )}
        </section>

      </main>
    </div>
    </AuthGuard>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <span className="font-semibold">{value}</span>
      <span className="text-white/40">{label}</span>
    </div>
  );
}

function BadgeCard({ badge, earned }) {
  return (
    <motion.div
      initial={earned ? { scale: 0.8, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      className={`card flex flex-col items-center text-center gap-2 py-4 px-3
        ${earned ? "border-av-primary/40 bg-av-primary/5" : "opacity-40 grayscale"}`}
    >
      <span className="text-3xl">{badgeEmoji(badge.badge_type)}</span>
      <span className="text-xs font-semibold leading-tight">{badge.name}</span>
      {badge.description && (
        <span className="text-xs text-white/40 leading-tight">{badge.description}</span>
      )}
      {earned && badge.earned_at && (
        <span className="text-xs text-white/30">{new Date(badge.earned_at).toLocaleDateString()}</span>
      )}
    </motion.div>
  );
}

function badgeEmoji(type) {
  const map = {
    streak:       "🔥",
    completion:   "🎓",
    quiz_master:  "🧠",
    speed_run:    "⚡",
    perfect_score:"💯",
  };
  return map[type] ?? "🏅";
}
