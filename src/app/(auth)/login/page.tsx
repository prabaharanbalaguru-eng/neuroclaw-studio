"use client";
// src/app/(auth)/login/page.tsx
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Zap } from "lucide-react";
import { loginSchema } from "@/lib/validations";
import { toast } from "@/components/ui/Toaster";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    const fd = new FormData(e.currentTarget);
    const data = { email: fd.get("email") as string, password: fd.get("password") as string };

    const parsed = loginSchema.safeParse(data);
    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors;
      setErrors({ email: fe.email?.[0] ?? "", password: fe.password?.[0] ?? "" });
      return;
    }

    setLoading(true);
    try {
      const res = await signIn("credentials", { ...parsed.data, redirect: false });
      if (res?.error) {
        setErrors({ general: "Invalid email or password" });
      } else {
        toast.success("Welcome back!");
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-lg bg-teal-500 grid place-items-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-lg tracking-tight">NeuroClaw Studio</span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight mb-1">Sign in</h1>
        <p className="text-sm text-neutral-500 mb-6">Enter your credentials to continue.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.general && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errors.general}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-600 uppercase tracking-wide">Email</label>
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 bg-white outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
            />
            {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-600 uppercase tracking-wide">Password</label>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 bg-white outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
            />
            {errors.password && <p className="text-xs text-red-500">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="text-sm text-neutral-500 text-center mt-6">
          Don't have an account?{" "}
          <Link href="/register" className="text-teal-600 hover:text-teal-700 font-medium transition-colors">
            Register
          </Link>
        </p>

        {/* Demo credentials */}
        <div className="mt-4 p-3 bg-neutral-100 rounded-lg border border-neutral-200">
          <p className="text-xs font-medium text-neutral-600 mb-1">Demo account</p>
          <p className="text-xs text-neutral-500 font-mono">demo@neuroclaw.io / demo1234</p>
        </div>
      </div>
    </div>
  );
}
