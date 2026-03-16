"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import useAuthStore from "@/store/authStore";

export default function RegisterPage() {
  const [form, setForm]       = useState({ username: "", email: "", password: "" });
  const { register, isLoading } = useAuthStore();
  const router                = useRouter();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const result = await register(form.username, form.email, form.password);
    if (result.success) {
      toast.success("Account created! Welcome to AutoMind 🚗");
      router.push("/dashboard");
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-av-primary to-av-secondary bg-clip-text text-transparent">
            AutoMind
          </h1>
          <p className="text-white/50 mt-2">Your journey into autonomous vehicles starts here.</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-5">
          <h2 className="text-xl font-semibold">Create account</h2>

          {[
            { label: "Username", key: "username", type: "text",     placeholder: "av_learner42" },
            { label: "Email",    key: "email",    type: "email",    placeholder: "you@example.com" },
            { label: "Password", key: "password", type: "password", placeholder: "••••••••" },
          ].map(({ label, key, type, placeholder }) => (
            <div key={key}>
              <label className="block text-sm text-white/60 mb-1">{label}</label>
              <input
                type={type}
                value={form[key]}
                onChange={set(key)}
                className="input"
                placeholder={placeholder}
                required
              />
            </div>
          ))}

          <button type="submit" className="btn-primary w-full" disabled={isLoading}>
            {isLoading ? "Creating account…" : "Get started"}
          </button>

          <p className="text-center text-sm text-white/50">
            Already have an account?{" "}
            <Link href="/login" className="text-av-primary hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
