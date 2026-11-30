
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import AuthLayout from "../../components/auth/auth-layout";
import { createClient } from "../../supabase/client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-[16px] w-[16px]" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.91c-.58 2.96-2.26 5.48-4.77 7.18l7.73 6C44.37 37.97 46.98 31.84 46.98 24.55Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.95 23.95 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 4)" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.15 1.45-4.9 2.3-8.17 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleGoogleSignIn() {
    setError("");
    setGoogleLoading(true);

    try {
      const supabase = createClient(keepLoggedIn);

      const { error: googleError } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/dashboard")}`,
          },
        });

      if (googleError) {
        setError(googleError.message);
        setGoogleLoading(false);
      }
    } catch {
      setError("Unable to sign in with Google. Please try again.");
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const supabase = createClient(keepLoggedIn);

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (loginError) {
        setError(
          loginError.message === "Invalid login credentials"
            ? "Incorrect email or password. Please try again."
            : loginError.message
        );
        return;
      }

      if (!data.user.email_confirmed_at) {
        await supabase.auth.signOut();

        router.replace(
          `/verify-email?email=${encodeURIComponent(normalizedEmail)}`
        );
        return;
      }

      // Check whether the merchant has completed onboarding.
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("onboarding_completed_at")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        throw new Error("Unable to verify your onboarding status. Please try again.");
      }

      if (!profile?.onboarding_completed_at) {
        router.replace("/subscriptions");
      } else {
        router.replace("/dashboard");
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="w-full">
        <div className="mb-5">
          <h1 className="text-[26px] font-bold tracking-tight text-[#171717]">
            Welcome back
          </h1>

          <p className="mt-1.5 text-[12px] text-[#777777]">
            Log in to manage your store and grow your business.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[12px] font-medium text-[#333333]"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email address"
              required
              className="h-[41px] w-full rounded-[7px] border border-[#E5E5E5] bg-white px-3 text-[12px] text-[#171717] outline-none transition placeholder:text-[12px] placeholder:text-[#A3A3A3] focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-[12px] font-medium text-[#333333]"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                className="h-[41px] w-full rounded-[7px] border border-[#E5E5E5] bg-white px-3 pr-11 text-[12px] text-[#171717] outline-none transition placeholder:text-[12px] placeholder:text-[#A3A3A3] focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center text-[#888888] transition hover:text-[#333333]"
              >
                {showPassword ? (
                  <EyeOff size={16} />
                ) : (
                  <Eye size={16} />
                )}
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <label
                htmlFor="keep-logged-in"
                className="flex cursor-pointer items-center gap-2 text-[12px] text-[#666666]"
              >
                <input
                  id="keep-logged-in"
                  type="checkbox"
                  checked={keepLoggedIn}
                  onChange={(event) =>
                    setKeepLoggedIn(event.target.checked)
                  }
                  className="h-[14px] w-[14px] cursor-pointer accent-[#F75221]"
                />
                Keep me logged in
              </label>

              <Link
                href="/forgot-password"
                className="shrink-0 text-[12px] font-medium text-[#F75221] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          {error && (
            <div className="rounded-[7px] border border-red-100 bg-red-50 p-2.5 text-[12px] text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="flex h-[41px] w-full items-center justify-center rounded-[7px] bg-[#F75221] text-[12px] font-semibold text-white transition hover:bg-[#E94719] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5E5E5]" />
          <span className="text-[10px] font-medium text-[#999999]">OR</span>
          <div className="h-px flex-1 bg-[#E5E5E5]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading || googleLoading}
          className="flex h-[41px] w-full items-center justify-center gap-2 rounded-[7px] border border-[#E5E5E5] bg-white text-[12px] font-medium text-[#333333] transition hover:bg-[#FAFAFA] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon />
          {googleLoading ? "Connecting to Google..." : "Continue with Google"}
        </button>
      </div>
    </AuthLayout>
  );
}
