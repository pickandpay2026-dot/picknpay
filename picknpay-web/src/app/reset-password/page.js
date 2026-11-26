"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await authApi.resetPassword({
        token: searchParams.get("token") || "",
        email: searchParams.get("email") || "",
        password,
        password_confirmation: confirmation,
      });
      setMessage(data.message);
      window.setTimeout(() => router.replace("/login"), 800);
    } catch (submitError) {
      setError(submitError.data?.message || "Unable to reset your password.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-3 py-6">
      <section className="glass-panel w-full max-w-sm rounded-xl p-5">
        <Link href="/" className="text-xl font-bold text-brand">PicknPay</Link>
        <h1 className="mt-5 text-3xl font-bold text-ink">Choose a new password</h1>
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <input
            type="password"
            required
            minLength={8}
            placeholder="New password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-border bg-black/25 px-4 py-2.5 text-sm text-ink"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Confirm new password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            className="w-full rounded-lg border border-border bg-black/25 px-4 py-2.5 text-sm text-ink"
          />
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          {message && <p role="status" className="text-sm text-aqua">{message}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="neon-button w-full rounded-lg bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60"
          >
            {isSubmitting ? "Resetting..." : "Reset password"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center text-sm text-muted">
          Loading password reset...
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
