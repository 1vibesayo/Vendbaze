
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import AuthLayout from "../../components/auth/auth-layout";
import { createClient } from "../../supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout mode="forgot">
      <div className="mb-5 text-left">
        <h1 className="text-[25px] font-bold tracking-[-0.045em] text-[#111111] sm:text-[27px]">
          Forgot Password?
        </h1>

        <p className="mt-1.5 text-[13px] leading-relaxed text-[#686868]">
          Enter the email address associated with your account. We will send
          you a link to reset your password.
        </p>
      </div>

      {success ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-green-100 bg-green-50 p-3 text-[13px] leading-relaxed text-green-700">
            If an account exists for this email, a password reset link has
            been sent. Please check your inbox.
          </div>

          <Link
            href="/login"
            className="flex h-[41px] w-full items-center justify-center rounded-lg bg-[#F75221] px-4 text-[13px] font-semibold text-white transition hover:bg-[#e84618]"
          >
            Back to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[13px] font-semibold text-[#555555]"
            >
              Email Address <span className="text-[#F75221]">*</span>
            </label>

            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="h-[41px] w-full rounded-lg border border-[#dedede] bg-white px-3 text-[13px] text-[#222222] outline-none transition placeholder:text-[13px] placeholder:text-[#c6c6c6] hover:border-[#bcbcbc] focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-100 bg-red-50 p-2.5 text-[13px] text-red-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-[41px] w-full rounded-lg bg-[#F75221] px-4 text-[13px] font-semibold text-white transition hover:bg-[#e84618] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Sending reset link..." : "Send Reset Link"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
