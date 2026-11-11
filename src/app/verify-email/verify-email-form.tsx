
"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ClipboardEvent,
  type KeyboardEvent,
  type ChangeEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "../../supabase/client";

export default function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const email = searchParams.get("email") ?? "";

  const [token, setToken] = useState<string[]>(Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const verificationCode = token.join("");

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((current) => current - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  function handleTokenChange(
    index: number,
    e: ChangeEvent<HTMLInputElement>
  ) {
    const value = e.target.value.replace(/\D/g, "");

    if (!value) {
      const updated = [...token];
      updated[index] = "";
      setToken(updated);
      return;
    }

    const updated = [...token];

    if (value.length > 1) {
      const digits = value.slice(0, 6 - index).split("");

      digits.forEach((digit, i) => {
        updated[index + i] = digit;
      });

      setToken(updated);

      const nextIndex = Math.min(index + digits.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    updated[index] = value;
    setToken(updated);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(
    index: number,
    e: KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !token[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLDivElement>) {
    e.preventDefault();

    const pastedCode = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pastedCode) return;

    setToken([
      ...pastedCode.split(""),
      ...Array(6 - pastedCode.length).fill(""),
    ]);

    inputRefs.current[Math.min(pastedCode.length, 5)]?.focus();
  }

  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) {
      setError("Email address is missing. Please register again.");
      return;
    }

    if (!/^\d{6}$/.test(verificationCode)) {
      setError("Enter the complete six-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: verificationError } =
        await supabase.auth.verifyOtp({
          email,
          token: verificationCode,
          type: "email",
        });

      if (verificationError) {
        setError(verificationError.message);
        return;
      }

      if (!data.user) {
        setError("Email verified, but we couldn't establish your session. Please log in.");
        return;
      }

      // Newly verified users must select a subscription before accessing the dashboard.
      router.replace("/subscriptions");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!email || cooldown > 0) return;

    setError("");
    setSuccess("");
    setResending(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
      });

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess("A new verification code has been sent to your email.");
      setCooldown(60);
      setToken(Array(6).fill(""));
      inputRefs.current[0]?.focus();
    } catch {
      setError("Unable to resend your code. Please try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-[25px] font-bold tracking-[-0.04em] text-[#171717] sm:text-[29px]">
          Verify your email
        </h1>

        <p className="mt-1.5 text-[12px] leading-relaxed text-[#737373]">
          We&apos;ve sent a six-digit verification code to{" "}
          <span className="font-semibold text-[#292929]">
            {email || "your email address"}
          </span>
          . Enter the code below to verify your account.
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[#292929]">
            Verification code
          </label>

          <div
            className="flex w-full justify-between gap-2 sm:gap-2.5"
            onPaste={handlePaste}
          >
            {token.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={digit}
                onChange={(e) => handleTokenChange(index, e)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                aria-label={`Verification digit ${index + 1}`}
                className="h-[48px] min-w-0 flex-1 rounded-lg border border-[#DEDEDE] bg-white text-center text-lg font-bold text-[#171717] outline-none transition focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10 sm:h-[54px]"
              />
            ))}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-100 bg-red-50 p-2.5 text-[12px] text-red-600"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="rounded-lg border border-green-100 bg-green-50 p-2.5 text-[12px] text-green-700"
          >
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || verificationCode.length !== 6}
          className="h-[41px] w-full rounded-lg bg-[#F75221] px-4 text-[12px] font-semibold text-white transition hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Verifying email..." : "Verify email"}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 text-center text-[12px]">
        <p className="text-[#737373]">Didn&apos;t receive the code?</p>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0 || !email}
          className="font-semibold text-[#F75221] transition hover:text-[#E84618] disabled:cursor-not-allowed disabled:text-[#A3A3A3]"
        >
          {resending
            ? "Sending new code..."
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : "Resend verification code"}
        </button>
      </div>
    </div>
  );
}