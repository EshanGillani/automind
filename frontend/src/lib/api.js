/**
 * Axios API client
 *
 * - Automatically attaches the Bearer access token from the auth store.
 * - On 401, attempts a single token refresh, then retries the original request.
 * - If the refresh also fails, the user is logged out.
 */
import axios from "axios";

// Use relative /api so browser requests go through Next.js rewrite proxy (avoids CORS).
// On the server side (SSR) we fall back to the direct backend URL.
const BASE_URL =
  typeof window !== "undefined"
    ? "/api"
    : (process.env.BACKEND_URL || "http://localhost:4000/api");

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,   // send HttpOnly refresh-token cookie
});

// ── Request interceptor: inject access token ──────────────────────────────────
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    // Access token is stored in memory (sessionStorage as a dev convenience —
    // replace with a proper in-memory variable in production)
    const token = sessionStorage.getItem("accessToken");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 / token refresh ─────────────────────────
let refreshing = null; // shared promise to collapse concurrent refresh calls

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    // Never intercept the refresh endpoint itself — avoids infinite retry loop
    const isRefreshCall = original?.url?.includes("/auth/refresh");
    if (error.response?.status === 401 && !original._retry && !isRefreshCall) {
      original._retry = true;
      try {
        if (!refreshing) {
          refreshing = api.post("/auth/refresh").finally(() => { refreshing = null; });
        }
        const { data } = await refreshing;
        sessionStorage.setItem("accessToken", data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        // Refresh failed — clear session and redirect
        sessionStorage.removeItem("accessToken");
        if (typeof window !== "undefined") window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
