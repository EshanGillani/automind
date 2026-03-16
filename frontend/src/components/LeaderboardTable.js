"use client";
/**
 * LeaderboardTable — renders a ranked list of users.
 * Highlights the current user's row with an accent border.
 */
import { TrophyIcon, FireIcon } from "@heroicons/react/24/solid";
import useAuthStore from "@/store/authStore";

const MEDAL = { 1: "🥇", 2: "🥈", 3: "🥉" };

export default function LeaderboardTable({ rows = [], myRank = null, loading = false }) {
  const { user } = useAuthStore();

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-av-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!rows.length) {
    return <p className="text-center text-white/40 py-12">No data yet — complete a lesson to appear here!</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-white/40 text-left border-b border-white/10">
            <th className="pb-3 w-12 text-center">Rank</th>
            <th className="pb-3 pl-2">Player</th>
            <th className="pb-3 text-right">XP</th>
            <th className="pb-3 text-right">Streak</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((row) => {
            const isMe = row.userId === user?.id;
            return (
              <tr key={row.userId}
                className={`transition-colors ${isMe ? "bg-av-primary/10 border-l-2 border-av-primary" : "hover:bg-white/5"}`}
              >
                <td className="py-3 text-center font-bold">
                  {MEDAL[row.rank] ?? <span className="text-white/40">#{row.rank}</span>}
                </td>
                <td className="py-3 pl-2">
                  <div className="flex items-center gap-2">
                    {/* Avatar placeholder */}
                    <div className="w-7 h-7 rounded-full bg-av-primary/30 flex items-center justify-center text-xs font-bold text-av-primary">
                      {row.username?.[0]?.toUpperCase()}
                    </div>
                    <span className={`font-medium ${isMe ? "text-av-primary" : ""}`}>
                      {row.username}
                      {isMe && <span className="text-xs text-white/40 ml-1">(you)</span>}
                    </span>
                  </div>
                </td>
                <td className="py-3 text-right font-semibold text-av-accent">
                  {Number(row.xp).toLocaleString()}
                </td>
                <td className="py-3 text-right">
                  <span className="flex items-center justify-end gap-1 text-orange-400">
                    <FireIcon className="w-3.5 h-3.5" />
                    {row.streak ?? 0}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {myRank && !rows.some((r) => r.userId === user?.id) && (
        <p className="text-center text-white/40 text-sm pt-4">Your rank: #{myRank}</p>
      )}
    </div>
  );
}
