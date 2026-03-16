/**
 * Gamification store (Zustand)
 * Holds badges, leaderboard data, XP history; receives real-time WS pushes.
 */
import { create } from "zustand";
import api from "@/lib/api";
import { wsClient } from "@/lib/websocket";

const useGamificationStore = create((set, get) => ({
  globalBoard:    [],
  weeklyBoard:    [],
  myGlobalRank:   null,
  myWeeklyRank:   null,
  badges:         [],
  xpHistory:      [],
  tokenHistory:   [],
  tokenBalance:   0,
  isLoading:      false,

  // Subscribe to WS once on mount
  subscribeWS() {
    const unsub1 = wsClient.on("leaderboard_update", ({ board, data }) => {
      if (board === "global") set({ globalBoard: data });
      if (board === "weekly") set({ weeklyBoard: data });
    });
    const unsub2 = wsClient.on("badge_unlock", ({ badge }) => {
      set((state) => ({ badges: [...state.badges, { ...badge, earned_at: new Date().toISOString() }] }));
    });
    const unsub3 = wsClient.on("xp_update", ({ xp }) => {
      // Delegated to authStore.patchUser — no duplicate state here
    });
    return () => { unsub1(); unsub2(); unsub3(); };
  },

  async fetchGlobalBoard(page = 1) {
    set({ isLoading: true });
    try {
      const { data } = await api.get("/leaderboard/global", { params: { page } });
      set({ globalBoard: data.rows, myGlobalRank: data.myRank, isLoading: false });
    } catch { set({ isLoading: false }); }
  },

  async fetchWeeklyBoard(page = 1) {
    set({ isLoading: true });
    try {
      const { data } = await api.get("/leaderboard/weekly", { params: { page } });
      set({ weeklyBoard: data.rows, myWeeklyRank: data.myRank, isLoading: false });
    } catch { set({ isLoading: false }); }
  },

  async fetchBadges() {
    const { data } = await api.get("/gamification/badges");
    set({ badges: data });
  },

  async fetchXPHistory() {
    const { data } = await api.get("/gamification/xp-history");
    set({ xpHistory: data });
  },

  async fetchTokenBalance() {
    const { data } = await api.get("/tokens/balance");
    set({ tokenBalance: data.balance });
  },

  async fetchTokenHistory() {
    const { data } = await api.get("/tokens/history");
    set({ tokenHistory: data });
  },

}));

export default useGamificationStore;
