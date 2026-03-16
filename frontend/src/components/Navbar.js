"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  HomeIcon,
  AcademicCapIcon,
  TrophyIcon,
  UserCircleIcon,
  Bars3Icon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { BoltIcon, FireIcon } from "@heroicons/react/24/solid";
import useAuthStore from "@/store/authStore";
import toast from "react-hot-toast";

const navLinks = [
  { href: "/dashboard",   label: "Home",    Icon: HomeIcon },
  { href: "/lessons",     label: "Learn",   Icon: AcademicCapIcon },
  { href: "/leaderboard", label: "Ranks",   Icon: TrophyIcon },
  { href: "/profile",     label: "Profile", Icon: UserCircleIcon },
];

export default function Navbar() {
  const pathname         = usePathname();
  const router           = useRouter();
  const { user, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    toast.success("Signed out");
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-50">
      <div className="absolute inset-0 bg-av-bg/75 backdrop-blur-xl border-b border-white/[0.06]" />
      <div className="relative max-w-6xl mx-auto px-5 h-[58px] flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-av-primary to-av-secondary flex items-center justify-center shadow-[0_2px_10px_rgba(99,102,241,0.45)]">
            <BoltIcon className="w-4 h-4 text-white" />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-white">AutoMind</span>
        </Link>

        {/* Desktop nav pill group */}
        <nav className="hidden md:flex items-center bg-white/[0.04] border border-white/[0.07] rounded-2xl p-1 gap-0.5">
          {navLinks.map(({ href, label, Icon }) => {
            const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
            return (
              <Link key={href} href={href}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[13px] font-medium transition-all duration-150
                  ${active
                    ? "bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
                    : "text-white/45 hover:text-white hover:bg-white/[0.05]"}`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="hidden md:flex items-center gap-2">
          {user && (
            <>
              {(user.streak_count ?? 0) > 0 && (
                <div className="stat-pill text-orange-400 text-[13px]">
                  <FireIcon className="w-3.5 h-3.5" />
                  {user.streak_count}d
                </div>
              )}
              <div className="stat-pill text-av-accent text-[13px]">
                <BoltIcon className="w-3.5 h-3.5" />
                {(user.xp ?? 0).toLocaleString()}
              </div>
            </>
          )}
          <button onClick={handleLogout}
            className="ml-1 text-[12px] text-white/30 hover:text-white/60 transition-colors px-2 py-1">
            Sign out
          </button>
        </div>

        {/* Mobile hamburger */}
        <button className="md:hidden p-2 text-white/60 hover:text-white transition-colors"
          onClick={() => setMenuOpen((o) => !o)}>
          {menuOpen ? <XMarkIcon className="w-5 h-5" /> : <Bars3Icon className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="relative md:hidden border-t border-white/[0.06] bg-av-bg/95 backdrop-blur-xl px-4 pb-5 pt-3 space-y-0.5">
          {navLinks.map(({ href, label, Icon }) => (
            <Link key={href} href={href}
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all
                ${pathname.startsWith(href)
                  ? "bg-white/[0.08] text-white"
                  : "text-white/55 hover:bg-white/[0.04] hover:text-white"}`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between px-1">
            {user && (
              <div className="stat-pill text-av-accent text-xs">
                <BoltIcon className="w-3 h-3" />
                {(user.xp ?? 0).toLocaleString()} XP
              </div>
            )}
            <button onClick={handleLogout}
              className="text-[13px] text-white/35 hover:text-white/70 transition-colors">
              Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
