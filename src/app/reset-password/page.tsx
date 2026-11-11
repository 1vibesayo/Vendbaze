
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AuthLayout from "../../components/auth/auth-layout";
import { createClient } from "../../supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      setValidSession(!error && !!data.session);
      setCheckingSession(false);
    }

    void checkSession();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setError(error.message);
        return;
      }

      await supabase.auth.signOut();
      router.push("/login?passwordReset=success");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout mode="reset">
      {checkingSession ? (
        <div className="py-10 text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#F75221] border-t-transparent" />
          <p className="mt-3 text-[13px] text-[#737373]">
            Verifying your reset link...
          </p>
        </div>
      ) : (
        <>
          <div className="mb-5">
            <h1 className="text-[25px] font-bold tracking-[-0.04em] text-[#171717] sm:text-[29px]">
              Reset your password
            </h1>

            <p className="mt-1.5 text-[13px] leading-relaxed text-[#737373]">
              {validSession
                ? "Create a new password to secure your Vendbaze account."
                : "Your password reset link may have expired. Request a new one to continue."}
            </p>
          </div>

          {!validSession ? (
            <div className="space-y-4">
              <p
                role="alert"
                className="rounded-lg border border-red-100 bg-red-50 p-3 text-[13px] leading-relaxed text-red-600"
              >
                This password reset link is invalid or has expired. Please
                request a new one.
              </p>

              <button
                type="button"
                onClick={() => router.push("/forgot-password")}
                className="h-[41px] w-full rounded-lg bg-[#F75221] px-4 text-[13px] font-semibold text-white transition hover:bg-[#E84618]"
              >
                Request a new reset link
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-[13px] font-semibold text-[#292929]"
                >
                  New password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your new password"
                    className="h-[41px] w-full rounded-lg border border-[#DEDEDE] bg-white px-3 pr-14 text-[13px] text-[#171717] outline-none transition placeholder:text-[13px] placeholder:text-[#A3A3A3] focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-3 text-[11px] font-semibold text-[#737373] transition hover:text-[#F75221]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>

                <p className="mt-1.5 text-[11px] text-[#8A8A8A]">
                  Use at least 8 characters.
                </p>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-[13px] font-semibold text-[#292929]"
                >
                  Confirm new password
                </label>

                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Enter your password again"
                    className="h-[41px] w-full rounded-lg border border-[#DEDEDE] bg-white px-3 pr-14 text-[13px] text-[#171717] outline-none transition placeholder:text-[13px] placeholder:text-[#A3A3A3] focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="absolute inset-y-0 right-3 text-[11px] font-semibold text-[#737373] transition hover:text-[#F75221]"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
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
                className="h-[41px] w-full rounded-lg bg-[#F75221] px-4 text-[13px] font-semibold text-white transition hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Updating password..." : "Update password"}
              </button>
            </form>
          )}
        </>
      )}
    </AuthLayout>
  );
}
