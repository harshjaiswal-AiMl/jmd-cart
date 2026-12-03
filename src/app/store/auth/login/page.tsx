"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { PrimaryButton } from "@/components/design-system";
import { BrandLogo } from "@/components/qcommerce";

function StoreLoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const notice = searchParams.get("notice");

  const [identifier, setIdentifier] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = identifier.trim();
    if (!val) {
      setError("Enter your registered email or 10-digit mobile number.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/store/v1/auth/login/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: val }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send verification code.");
        return;
      }

      const params = new URLSearchParams({
        purpose: "login",
        email: val.includes("@") ? val.toLowerCase() : initialEmail || val,
        masked: data.maskedEmail || val,
      });
      router.push(`/store/auth/verify?${params.toString()}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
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
            href="/store/onboarding"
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
          Welcome back
        </h1>
        <p className="text-[14px] mt-1.5" style={{ color: jmdColors.textSecondary }}>
          Sign in with a 4-digit OTP sent to your registered email.
        </p>

        {notice === "exists" && (
          <div
            className="mt-4 p-3.5 text-[13px] font-semibold"
            style={{
              backgroundColor: jmdColors.discountBadgeBg,
              color: jmdColors.discountBadgeText,
              borderRadius: jmdRadii.sm,
            }}
          >
            An account with these details already exists. Sign in below using Email OTP.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="p-3.5 text-[13px] font-semibold"
              style={{
                backgroundColor: jmdColors.dangerBg,
                color: jmdColors.dangerRed,
                borderRadius: jmdRadii.sm,
              }}
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-identifier" className="block text-[13px] font-bold mb-1.5">
              Email or Mobile Number
            </label>
            <input
              id="login-identifier"
              type="text"
              placeholder="you@example.com or 9876543210"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full min-h-[48px] px-4 text-[15px] font-medium outline-none"
              style={{
                backgroundColor: jmdColors.surfaceGrey,
                borderRadius: jmdRadii.md,
              }}
            />
          </div>

          <PrimaryButton
            type="submit"
            label="Send 4-Digit Code"
            loading={loading}
            trailingIcon={<ArrowRight className="w-4 h-4" />}
          />
        </form>

        <p className="text-center text-[13px] mt-5" style={{ color: jmdColors.textSecondary }}>
          New to jmdcart?{" "}
          <Link href="/store/auth/signup" className="font-bold underline" style={{ color: jmdColors.primaryBlack }}>
            Create account
          </Link>
        </p>
      </div>

      <p className="text-center text-[11px]" style={{ color: jmdColors.textMuted }}>
        Protected by jmdcart Email-OTP Security
      </p>
    </main>
  );
}

export default function StoreLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <StoreLoginInner />
    </Suspense>
  );
}
