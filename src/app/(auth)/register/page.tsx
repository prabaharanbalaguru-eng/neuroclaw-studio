"use client";
// src/app/(auth)/register/page.tsx
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Loader2, Zap } from "lucide-react";
import { registerSchema } from "@/lib/validations";
import { toast } from "@/components/ui/Toaster";

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    const fd = new FormData(e.currentTarget);
    const data = {
      name: fd.get("name") as string,
      email: fd.get("email") as string,
      password: fd.get("password") as string,
    };

    const parsed = registerSchema.safeParse(data);
    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors;
      setErrors({ name: fe.name?.[0] ?? "", email: fe.email?.[0] ?? "", password: fe.password?.[0] ?? "" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setErrors({ email: "Email already registered" });
        } else if (json.details) {
          const fe = json.details;
          setErrors({ name: fe.name?.[0] ?? "", email: fe.email?.[0] ?? "", password: fe.password?.[0] ?? "" });
        } else {
          setErrors({ general: json.error ?? "Registration failed" });
        }
        return;
      }

      // Auto sign-in after registration
      await signIn("credentials", { email: parsed.data.email, password: parsed.data.password, redirect: false });
      toast.success("Account created!", "Welcome to NeuroClaw Studio");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-lg bg-teal-500 grid place-items-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-lg tracking-tight">NeuroClaw Studio</span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight mb-1">Create account</h1>
        <p className="text-sm text-neutral-500 mb-6">Start building AI agent swarms for free.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.general && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errors.general}
            </div>
          )}
          {[
            { name: "name", label: "Full name", type: "text", placeholder: "Jane Smith", ac: "name" },
            { name: "email", label: "Email", type: "email", placeholder: "you@example.com", ac: "email" },
            { name: "password", label: "Password", type: "password", placeholder: "Min 8 chars, 1 uppercase, 1 number", ac: "new-password" },
          ].map((f) => (
            <div key={f.name} className="space-y-1">
              <label className="text-xs font-medium text-neutral-600 uppercase tracking-wide">{f.label}</label>
              <input
                name={f.name}
                type={f.type}
                autoComplete={f.ac}
                placeholder={f.placeholder}
                className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 bg-white outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
              />
              {errors[f.name] && <p className="text-xs text-red-500">{errors[f.name]}</p>}
            </div>
          ))}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-sm text-neutral-500 text-center mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-teal-600 hover:text-teal-700 font-medium transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
