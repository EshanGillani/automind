"use client";
/**
 * HydrationProvider — runs authStore.hydrate() once on mount to silently
 * restore the user session from the refresh-token cookie before any page
 * component renders. Renders children immediately (no loading gate) so
 * Next.js RSC streaming isn't blocked.
 */
import { useEffect } from "react";
import useAuthStore from "@/store/authStore";

export default function HydrationProvider({ children }) {
  const hydrate = useAuthStore((s) => s.hydrate);
  useEffect(() => { hydrate(); }, [hydrate]);
  return children;
}
