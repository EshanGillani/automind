"use client";
/**
 * AuthGuard — wraps any protected page.
 * Waits for the auth store to finish hydrating before deciding
 * whether to redirect to /login, so a full-page reload never
 * flickers to /login while the session is being restored.
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "@/store/authStore";

export default function AuthGuard({ children }) {
  const { user, isHydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!isHydrated) return;          // still restoring session — wait
    if (!user) router.replace("/login");
  }, [user, isHydrated, router]);

  // Show spinner until we know the auth state
  if (!isHydrated || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-av-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return children;
}
