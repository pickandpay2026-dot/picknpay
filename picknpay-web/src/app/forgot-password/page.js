"use client";

import { useState } from "react";
import Link from "next/link";
import { authApi } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const data = await authApi.forgotPassword(email.trim());
      setMessage(data.message);
    } catch (submitError) {
      setError(submitError.status === 422
        ? submitError.data?.message || "Enter a valid email address."
        : "Unable to send a reset link. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-3 py-6">
      <section className="glass-panel w-full max-w-sm rounded-xl p-5">
        <Link href="/" className="text-xl font-bold text-brand">PicknPay</Link>
        <h1 className="mt-5 text-3xl font-bold text-ink">Reset your password</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Enter your account email to request a password reset link.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <label htmlFor="email" className="block text-sm font-medium text-ink">
            Email address
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-border bg-black/25 px-4 py-2.5 text-sm text-ink"
          />
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          {message && <p role="status" className="text-sm text-aqua">{message}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="neon-button w-full rounded-lg bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60"
          >
            {isSubmitting ? "Sending..." : "Send reset link"}
          </button>
        </form>
        <Link href="/login" className="mt-4 block text-center text-sm text-aqua">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}
