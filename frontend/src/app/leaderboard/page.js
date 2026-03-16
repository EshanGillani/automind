"use client";
/**
 * Leaderboard page — /leaderboard
 * Shows global and weekly boards, updated in real-time via WebSocket.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthGuard      from "@/components/AuthGuard";
import useAuthStore         from "@/store/authStore";
import useGamificationStore from "@/store/gamificationStore";
import Navbar               from "@/components/Navbar";
import LeaderboardTable     from "@/components/LeaderboardTable";

const TABS = ["global", "weekly"];

export default function LeaderboardPage() {
  const { user }                                               = useAuthStore();
  const { globalBoard, weeklyBoard, myGlobalRank, myWeeklyRank,
          fetchGlobalBoard, fetchWeeklyBoard, isLoading, subscribeWS } = useGamificationStore();
  const router                                                 = useRouter();
  const [tab, setTab]                                          = useState("global");

  useEffect(() => {
    fetchGlobalBoard();
    fetchWeeklyBoard();
    const unsub = subscribeWS();
    return unsub;
  }, [user]);

  const rows   = tab === "global" ? globalBoard : weeklyBoard;
  const myRank = tab === "global" ? myGlobalRank : myWeeklyRank;

  return (
    <AuthGuard>
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">

        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Leaderboard</h1>
          {myRank && (
            <span className="text-sm text-white/50">
              Your rank: <span className="font-semibold text-av-primary">#{myRank}</span>
            </span>
          )}
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 bg-white/5 rounded-xl p-1 w-fit">
          {TABS.map((t) => (
            <button key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors
                ${tab === t ? "bg-av-primary text-white" : "text-white/50 hover:text-white"}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="card">
          <LeaderboardTable rows={rows} myRank={myRank} loading={isLoading} />
        </div>

        <p className="text-center text-xs text-white/30">
          Updates in real-time · Weekly board resets each Monday
        </p>
      </main>
    </div>
    </AuthGuard>
  );
}
