"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { PrimaryButton } from "@/components/design-system";
import { BrandLogo } from "@/components/qcommerce";

const OTP_LENGTH = 4;

function VerifyOtpInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const masked = searchParams.get("masked") || email;
  const purpose = searchParams.get("purpose") === "signup" ? "signup" : "login";

  const [digits, setDigits] = useState<string[]>(["", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(30);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const handleChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[idx] = "";
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      // Paste or autofill support
      const chars = clean.slice(0, OTP_LENGTH).split("");
      const next = ["", "", "", ""];
      chars.forEach((ch, i) => {
        next[i] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(chars.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = digits.join("");
    if (code.length !== OTP_LENGTH) {
      setError(`Please enter the ${OTP_LENGTH}-digit code.`);
      triggerShake();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/store/v1/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          otp: code,
          purpose,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        if (data.code === "OTP_LOCKED") {
          setLocked(true);
        }
        triggerShake();
        return;
      }

      if (typeof window !== "undefined") {
        window.localStorage.setItem("jmd_onboarded", "1");
      }
      router.replace("/store");
    } catch {
      setError("Network error. Please try again.");
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    try {
      const res = await fetch("/api/store/v1/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.retryAfterSeconds) setCooldown(data.retryAfterSeconds);
        setError(data.error || "Could not resend code.");
        return;
      }
      setDigits(["", "", "", ""]);
      setLocked(false);
      setCooldown(data.resendCooldownSeconds || 30);
      inputRefs.current[0]?.focus();
    } catch {
      setError("Network error while resending.");
    } finally {
      setResending(false);
    }
  };

  return (
    <main
      className="min-h-screen max-w-[430px] mx-auto flex flex-col justify-between px-5 py-6"
      style={{
        backgroundColor: jmdColors.white,
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      <div>
        <div className="flex items-center justify-between mb-6">
          <Link
            href={purpose === "signup" ? "/store/auth/signup" : "/store/auth/login"}
            aria-label="Back"
            className="w-11 h-11 flex items-center justify-center rounded-full"
            style={{ backgroundColor: jmdColors.surfaceGrey }}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <BrandLogo variant="full" size="sm" />
          <div className="w-11" />
        </div>

        <h1 className="text-[26px] leading-[32px] font-extrabold tracking-tight">
          Enter verification code
        </h1>
        <p className="text-[14px] mt-1.5" style={{ color: jmdColors.textSecondary }}>
          We&apos;ve sent a 4-digit code to{" "}
          <span className="font-bold" style={{ color: jmdColors.textPrimary }}>
            {masked}
          </span>
        </p>

        <form onSubmit={handleVerify} className="mt-7 space-y-6">
          <div
            className={`grid grid-cols-4 gap-3 transition-transform ${
              shake ? "animate-[shake_0.35s_ease-in-out]" : ""
            }`}
          >
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                maxLength={4}
                aria-label={`OTP digit ${idx + 1}`}
                value={digit}
                disabled={locked || loading}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-[60px] text-center text-[24px] font-extrabold outline-none transition-all"
                style={{
                  backgroundColor: jmdColors.surfaceGrey,
                  borderRadius: jmdRadii.md,
                  border: error
                    ? `2px solid ${jmdColors.dangerRed}`
                    : digit
                      ? `2px solid ${jmdColors.primaryBlack}`
                      : "2px solid transparent",
                }}
              />
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 text-[13px] font-semibold text-center"
              style={{
                backgroundColor: jmdColors.dangerBg,
                color: jmdColors.dangerRed,
                borderRadius: jmdRadii.sm,
              }}
            >
              {error}
            </div>
          )}

          <PrimaryButton
            type="submit"
            label="Verify"
            loading={loading}
            disabled={locked || digits.join("").length !== OTP_LENGTH}
          />
        </form>

        <div className="mt-6 flex items-center justify-between text-[13px]">
          <button
            type="button"
            disabled={cooldown > 0 || resending}
            onClick={handleResend}
            className="font-bold disabled:opacity-45"
            style={{ color: jmdColors.primaryBlack }}
          >
            {resending
              ? "Sending..."
              : cooldown > 0
                ? `Resend OTP in ${cooldown}s`
                : "Resend OTP"}
          </button>

          <Link
            href={purpose === "signup" ? "/store/auth/signup" : "/store/auth/login"}
            className="font-semibold underline"
            style={{ color: jmdColors.textSecondary }}
          >
            Change email
          </Link>
        </div>
      </div>

      <p className="text-center text-[11px]" style={{ color: jmdColors.textMuted }}>
        Code valid for 5 minutes · Single-use only
      </p>
    </main>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <VerifyOtpInner />
    </Suspense>
  );
}
