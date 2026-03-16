/**
 * Auth store (Zustand)
 *
 * Holds user profile and manages auth state. The access token is stored in
 * sessionStorage (not this store) to prevent accidental serialisation.
 */
import { create } from "zustand";
import api from "@/lib/api";
import { wsClient } from "@/lib/websocket";

const useAuthStore = create((set, get) => ({
  user:        null,
  isLoading:   false,
  isHydrated:  false,

  // ── Actions ──────────────────────────────────────────────────────────────────

  async login(email, password) {
    set({ isLoading: true });
    try {
      const { data } = await api.post("/auth/login", { email, password });
      sessionStorage.setItem("accessToken", data.accessToken);
      wsClient.connect(data.accessToken);
      // isHydrated must be true so AuthGuard renders the protected page immediately
      set({ user: data.user, isLoading: false, isHydrated: true });
      return { success: true };
    } catch (err) {
      set({ isLoading: false });
      const errData = err.response?.data;
      const message = errData?.error
        ?? (Array.isArray(errData?.errors) ? errData.errors[0]?.msg : null)
        ?? "Login failed";
      return { success: false, error: message };
    }
  },

  async register(username, email, password) {
    set({ isLoading: true });
    try {
      const { data } = await api.post("/auth/register", { username, email, password });
      sessionStorage.setItem("accessToken", data.accessToken);
      wsClient.connect(data.accessToken);
      // isHydrated must be true so AuthGuard renders the protected page immediately
      set({ user: data.user, isLoading: false, isHydrated: true });
      return { success: true };
    } catch (err) {
      set({ isLoading: false });
      const errData = err.response?.data;
      const message = errData?.error
        ?? (Array.isArray(errData?.errors) ? errData.errors[0]?.msg : null)
        ?? "Registration failed";
      return { success: false, error: message };
    }
  },

  async logout() {
    await api.post("/auth/logout").catch(() => {});
    sessionStorage.removeItem("accessToken");
    wsClient.disconnect();
    set({ user: null });
  },

  /** Call once on app mount to restore session from refresh cookie */
  async hydrate() {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      // Try silent refresh
      try {
        const { data } = await api.post("/auth/refresh");
        sessionStorage.setItem("accessToken", data.accessToken);
        const { data: me } = await api.get("/auth/me");
        wsClient.connect(data.accessToken);
        set({ user: me, isHydrated: true });
        return;
      } catch {
        set({ isHydrated: true });
        return;
      }
    }
    try {
      const { data: me } = await api.get("/auth/me");
      wsClient.connect(token);
      set({ user: me, isHydrated: true });
    } catch {
      set({ isHydrated: true });
    }
  },

  /** Update local user XP/tokens after gamification events */
  patchUser(patch) {
    set((state) => ({ user: state.user ? { ...state.user, ...patch } : state.user }));
  },
}));

export default useAuthStore;
