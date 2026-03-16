"use client";
/**
 * TokenWallet — shows the user's AV-Token balance and transaction history.
 * compact=true → stat card for dashboard; compact=false → full panel with history.
 */
import { useState } from "react";
import { CurrencyDollarIcon } from "@heroicons/react/24/solid";
import useGamificationStore from "@/store/gamificationStore";

export default function TokenWallet({ balance = 0, compact = false }) {
  if (compact) {
    return (
      <div className="card flex flex-col items-center text-center gap-1">
        <span className="text-3xl font-bold text-av-token flex items-center gap-1">
          <CurrencyDollarIcon className="w-7 h-7" />
          {balance}
        </span>
        <span className="text-sm text-white/50">AV-Tokens</span>
      </div>
    );
  }

  return <FullWallet balance={balance} />;
}

function FullWallet({ balance }) {
  const { tokenHistory, fetchTokenHistory } = useGamificationStore();
  const [loaded, setLoaded] = useState(false);

  async function handleLoadHistory() {
    if (!loaded) { await fetchTokenHistory(); setLoaded(true); }
  }

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">AV-Token Wallet</h3>
        <span className="text-av-token font-bold text-xl flex items-center gap-1">
          <CurrencyDollarIcon className="w-5 h-5" />
          {balance}
        </span>
      </div>

      <div className="flex gap-2">
        <button onClick={handleLoadHistory} className="btn-secondary text-sm py-1.5 px-3">
          Transaction History
        </button>
      </div>

      {loaded && tokenHistory.length > 0 && (
        <ul className="divide-y divide-white/5 max-h-48 overflow-y-auto text-sm">
          {tokenHistory.map((tx) => (
            <li key={tx.id} className="py-2 flex justify-between">
              <span className="text-white/60 capitalize">{tx.operation} — {tx.reason}</span>
              <span className={tx.operation === "mint" ? "text-av-token" : "text-red-400"}>
                {tx.operation === "mint" ? "+" : "-"}{tx.amount}
              </span>
            </li>
          ))}
        </ul>
      )}

      {loaded && tokenHistory.length === 0 && (
        <p className="text-white/40 text-sm">No token transactions yet.</p>
      )}
    </div>
  );
}
